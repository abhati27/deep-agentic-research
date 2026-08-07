import { Router } from 'express';
import { createStream } from '../lib/sse.js';
import { runResearch, ResearchError } from '../graph/research-graph.js';
import { completeText, ProviderError } from '../ai/providers.js';
import { remaining, consume } from '../lib/quota.js';
import * as db from '../db/index.js';

export const chatRouter = Router();

// Client-supplied keys (from the browser's localStorage) arrive in a header so
// they stay out of the request body and the URL. They're used per-request and
// never written to disk. Env vars are the fallback.
function resolveKeys(req) {
  let keys = {};
  try {
    keys = JSON.parse(req.get('x-provider-keys') || '{}');
  } catch {
    keys = {};
  }
  return keys;
}

export const ENV_KEYS = {
  openai: 'OPENAI_API_KEY',
  google: 'GOOGLE_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  together: 'TOGETHER_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
  groq: 'GROQ_API_KEY',
};

function keyFor(provider, clientKeys) {
  return clientKeys[provider] || (ENV_KEYS[provider] ? process.env[ENV_KEYS[provider]] : '') || '';
}

chatRouter.post('/chat', async (req, res) => {
  const { message, mode = 'search', provider, model, baseUrl, maxDepth } = req.body || {};
  let { chatId } = req.body || {};

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'A message is required.' });
  }
  if (!provider || !model) {
    return res.status(400).json({ error: 'A provider and model are required.' });
  }

  const clientKeys = resolveKeys(req);
  const modelCtx = {
    providerId: provider,
    model,
    apiKey: keyFor(provider, clientKeys),
    baseUrl,
  };
  const tavilyKey = clientKeys.tavily || process.env.TAVILY_API_KEY || '';

  // A request runs "on the house" when it uses the host's key rather than one
  // the visitor supplied. Those are the only requests that count against the
  // free allowance; bring-your-own-key requests are unlimited.
  const usingHostKey = !clientKeys[provider] && !!(ENV_KEYS[provider] && process.env[ENV_KEYS[provider]]);
  if (usingHostKey && remaining(req.ip) <= 0) {
    return res.status(429).json({
      error: 'You’ve used up the free messages on this demo. Add your own API key in Settings to keep going.',
      limitReached: true,
    });
  }

  // Persist the user turn (creating the chat on the first message).
  const isNewChat = !chatId;
  if (isNewChat) {
    const chat = db.createChat(titleFrom(message));
    chatId = chat.id;
  }
  db.addMessage(chatId, 'user', message, mode);
  db.touchChat(chatId);

  const freeRemaining = usingHostKey ? consume(req.ip) : null;

  const stream = createStream(req, res);
  stream.send('start', { chatId, freeRemaining });

  // Capture the trail as it streams so we can persist it once done.
  const activities = [];
  const sources = [];
  const emit = (event, data) => {
    if (event === 'activity') activities.push(data);
    if (event === 'source') sources.push(data);
    stream.send(event, data);
  };

  try {
    const { text } = await runResearch({
      query: message,
      mode,
      model: modelCtx,
      tavilyKey,
      emit,
      signal: stream.signal,
      maxDepth: clampDepth(maxDepth),
    });

    if (!stream.signal.aborted) {
      const messageId = db.addMessage(chatId, 'assistant', text, mode);
      db.saveResearchTrail(messageId, activities, sources);
      db.touchChat(chatId);
      stream.send('done', { chatId, messageId });
    }
  } catch (err) {
    const msg =
      err instanceof ProviderError || err instanceof ResearchError
        ? err.message
        : err.name === 'AbortError'
        ? 'Stopped.'
        : 'Something went wrong while researching. Please try again.';
    if (err.name !== 'AbortError') console.error('[chat] research failed:', err);
    stream.send('error', { message: msg });
  } finally {
    stream.close();
  }

  // Best-effort: upgrade the placeholder title to a model-generated one, but
  // only for a brand-new chat that actually completed. Skipping aborted runs
  // avoids leaving an orphaned generation request in flight.
  if (isNewChat && !stream.signal.aborted) {
    maybeGenerateTitle(chatId, message, modelCtx);
  }
});

function titleFrom(message) {
  const clean = message.replace(/\s+/g, ' ').trim();
  return clean.length > 48 ? clean.slice(0, 48) + '…' : clean;
}

function clampDepth(d) {
  const n = Number(d);
  if (!Number.isFinite(n)) return 4;
  return Math.min(6, Math.max(1, Math.round(n)));
}

async function maybeGenerateTitle(chatId, message, modelCtx) {
  if (!modelCtx.apiKey && modelCtx.providerId !== 'ollama') return;
  // Bound this side-call so a slow model can't leave it running indefinitely.
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 20000);
  try {
    const title = await completeText({
      ...modelCtx,
      signal: ac.signal,
      system: 'Write a 3-6 word title for this research topic. Reply with only the title, no quotes.',
      messages: [{ role: 'user', content: message }],
    });
    const clean = title.replace(/^["']|["']$/g, '').replace(/\s+/g, ' ').trim();
    if (clean && clean.length <= 60) db.renameChatTitle(chatId, clean);
  } catch {
    /* title generation is best-effort */
  } finally {
    clearTimeout(timer);
  }
}
