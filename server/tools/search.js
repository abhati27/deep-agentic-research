// Web search via Tavily. A single call returns ranked results together with
// the extracted page content (include_raw_content), so search and extraction
// collapse into one network round-trip per query.

const TAVILY_ENDPOINT = 'https://api.tavily.com/search';

// Cap how much extracted text we keep per source. Long pages otherwise blow
// the model's context budget and add little over the first few thousand chars.
const MAX_CONTENT_CHARS = 1500;

export function hasSearch(apiKey) {
  return Boolean(apiKey);
}

export async function webSearch(query, { apiKey, maxResults = 5, signal } = {}) {
  if (!apiKey) throw new SearchError('No Tavily API key configured.');

  const res = await fetch(TAVILY_ENDPOINT, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: 'advanced',
      max_results: maxResults,
      include_raw_content: true,
      include_answer: false,
    }),
  });

  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.text()).slice(0, 200);
    } catch {
      /* ignore */
    }
    throw new SearchError(
      res.status === 401 || res.status === 403
        ? 'Tavily rejected the API key.'
        : `Tavily search failed (${res.status}). ${detail}`
    );
  }

  const json = await res.json();
  return (json.results || []).map((r) => ({
    url: r.url,
    title: r.title || r.url,
    snippet: r.content || '',
    content: clip(r.raw_content || r.content || ''),
  }));
}

function clip(text) {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  return trimmed.length > MAX_CONTENT_CHARS ? trimmed.slice(0, MAX_CONTENT_CHARS) + '…' : trimmed;
}

export class SearchError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SearchError';
  }
}
