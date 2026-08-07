// Provider router.
//
// Every provider is reached through one of two wire formats: the OpenAI
// chat-completions shape (which OpenAI, DeepSeek, Together, OpenRouter, a
// local Ollama server, and most custom endpoints all speak) or Anthropic's
// Messages API. Google Gemini has its own shape and gets a small adapter.
//
// Each provider exposes a single primitive — `stream(opts)`, an async
// generator of text chunks. `complete()` is just that stream joined. Keeping
// one code path for streaming and non-streaming avoids drift between them.

const OPENAI_COMPATIBLE = {
  openai: { baseUrl: 'https://api.openai.com/v1', label: 'OpenAI' },
  deepseek: { baseUrl: 'https://api.deepseek.com/v1', label: 'DeepSeek' },
  together: { baseUrl: 'https://api.together.xyz/v1', label: 'Together AI' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', label: 'OpenRouter' },
  groq: { baseUrl: 'https://api.groq.com/openai/v1', label: 'Groq' },
  // Local models via Ollama's OpenAI-compatible endpoint. No key required.
  // Use 127.0.0.1 rather than "localhost": Node's fetch resolves localhost to
  // IPv6 (::1) first, and Ollama listens on IPv4 only, so "localhost" hangs.
  ollama: { baseUrl: 'http://127.0.0.1:11434/v1', label: 'Local (Ollama)', keyless: true },
};

// Cap generation length so a rambling model can't run unbounded.
const MAX_OUTPUT_TOKENS = 4096;

// Transient statuses worth a retry (overload, rate limit, gateway errors).
// Free tiers 503 fairly often, so a couple of backed-off retries smooth that
// over before the request reaches the streaming loop.
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function backoffDelay(attempt) {
  return Math.min(4000, 500 * 2 ** attempt) + Math.floor(Math.random() * 200);
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      },
      { once: true }
    );
  });
}

// fetch that retries transient failures before the response is consumed.
async function fetchWithRetry(url, options, retries = 2) {
  let attempt = 0;
  while (true) {
    let res;
    try {
      res = await fetch(url, options);
    } catch (err) {
      if (err.name === 'AbortError' || attempt >= retries) throw err;
      await wait(backoffDelay(attempt++), options.signal);
      continue;
    }
    if (RETRYABLE_STATUS.has(res.status) && attempt < retries) {
      // Respect a Retry-After hint (seconds) when present, capped so we never
      // hang too long; otherwise use exponential backoff.
      const retryAfter = Number(res.headers.get('retry-after'));
      const delay =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1000 + 500, 13000)
          : backoffDelay(attempt);
      try {
        await res.text(); // release the connection before retrying
      } catch {
        /* ignore */
      }
      await wait(delay, options.signal);
      attempt++;
      continue;
    }
    return res;
  }
}

class ProviderError extends Error {
  constructor(message, { retryable = false } = {}) {
    super(message);
    this.name = 'ProviderError';
    this.retryable = retryable;
  }
}

function resolveProvider(providerId, { baseUrl } = {}) {
  if (OPENAI_COMPATIBLE[providerId]) {
    return { kind: 'openai', ...OPENAI_COMPATIBLE[providerId] };
  }
  if (providerId === 'anthropic') {
    return { kind: 'anthropic', baseUrl: 'https://api.anthropic.com', label: 'Anthropic' };
  }
  if (providerId === 'google') {
    return {
      kind: 'google',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      label: 'Google',
    };
  }
  // Custom providers carry their own base URL from the UI and speak the
  // OpenAI shape.
  if (providerId && providerId.startsWith('custom')) {
    if (!baseUrl) throw new ProviderError('Custom provider is missing a base URL.');
    return { kind: 'openai', baseUrl: baseUrl.replace(/\/$/, ''), label: 'Custom' };
  }
  throw new ProviderError(`Unknown provider "${providerId}".`);
}

// Turn a system prompt + turns into the two wire shapes we support.
function toChatMessages(system, messages) {
  const out = [];
  if (system) out.push({ role: 'system', content: system });
  return out.concat(messages);
}

async function* streamOpenAI({ provider, model, apiKey, system, messages, signal }) {
  const res = await fetchWithRetry(`${provider.baseUrl}/chat/completions`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({
      model,
      messages: toChatMessages(system, messages),
      stream: true,
      max_tokens: MAX_OUTPUT_TOKENS,
    }),
  });

  if (!res.ok) throw await httpError(res, provider.label);

  for await (const data of readSse(res, signal)) {
    if (data === '[DONE]') return;
    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      continue;
    }
    const delta = parsed.choices?.[0]?.delta?.content;
    if (delta) yield delta;
  }
}

async function* streamAnthropic({ provider, model, apiKey, system, messages, signal }) {
  const res = await fetchWithRetry(`${provider.baseUrl}/v1/messages`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      stream: true,
      ...(system ? { system } : {}),
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  if (!res.ok) throw await httpError(res, provider.label);

  for await (const data of readSse(res, signal)) {
    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      continue;
    }
    if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
      yield parsed.delta.text;
    }
  }
}

// Gemini via its streaming endpoint (SSE). Thinking models can take a while to
// finish a full response, so streaming keeps tokens flowing instead of blocking
// on one long non-streaming call.
async function* streamGoogle({ provider, model, apiKey, system, messages, signal }) {
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  const res = await fetchWithRetry(
    `${provider.baseUrl}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${apiKey}`,
    {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      }),
    }
  );

  if (!res.ok) throw await httpError(res, provider.label);

  for await (const data of readSse(res, signal)) {
    if (data === '[DONE]') return;
    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      continue;
    }
    const parts = parsed.candidates?.[0]?.content?.parts || [];
    for (const p of parts) {
      if (p.text) yield p.text;
    }
  }
}

const STREAMERS = {
  openai: streamOpenAI,
  anthropic: streamAnthropic,
  google: streamGoogle,
};

// Public API ----------------------------------------------------------------

// Returns an async generator of text chunks.
export async function* streamText({ providerId, model, apiKey, baseUrl, system, messages, signal }) {
  const provider = resolveProvider(providerId, { baseUrl });
  if (!apiKey && !provider.keyless) {
    throw new ProviderError(`No API key configured for ${provider.label}.`);
  }
  yield* STREAMERS[provider.kind]({ provider, model, apiKey, system, messages, signal });
}

// Convenience wrapper for the non-streaming internal steps (query planning,
// gap analysis, title generation).
export async function completeText(opts) {
  let out = '';
  for await (const chunk of streamText(opts)) out += chunk;
  return out.trim();
}

export { ProviderError };

// Helpers -------------------------------------------------------------------

async function httpError(res, label) {
  let detail = '';
  try {
    detail = (await res.text()).slice(0, 300);
  } catch {
    /* ignore */
  }
  const retryable = res.status === 429 || res.status >= 500;
  const base =
    res.status === 401 || res.status === 403
      ? `${label} rejected the API key (${res.status}).`
      : `${label} request failed (${res.status}).`;
  return new ProviderError(detail ? `${base} ${detail}` : base, { retryable });
}

// Yield the `data:` payload of each SSE line from a fetch Response body.
async function* readSse(res, signal) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      if (signal?.aborted) return;
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let idx;
      while ((idx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (line.startsWith('data:')) yield line.slice(5).trim();
      }
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}
