// The agentic loop: plan queries, search, extract, analyze findings, decide
// whether gaps remain, then synthesize a cited answer. `search` mode is just
// the single-pass degenerate case of the same pipeline.
//
// Everything observable — searches, sources, per-depth analysis, the streamed
// answer — is pushed out through `emit(event, data)` so the caller can forward
// it to the browser as SSE and persist it.

import { streamText, completeText } from '../ai/providers.js';
import { webSearch, hasSearch } from './search.js';

export async function runResearch({ query, mode, model, tavilyKey, emit, signal, maxDepth = 4 }) {
  if (mode === 'deep-research') {
    return deepResearch({ query, model, tavilyKey, emit, signal, maxDepth });
  }
  return quickSearch({ query, model, tavilyKey, emit, signal });
}

// --- Quick search: one pass of search → extract → answer -------------------

async function quickSearch({ query, model, tavilyKey, emit, signal }) {
  const sources = [];

  if (hasSearch(tavilyKey)) {
    emit('activity', { type: 'search', status: 'pending', message: `Searching for "${truncate(query, 60)}"` });
    const results = await webSearch(query, { apiKey: tavilyKey, maxResults: 5, signal });
    emit('activity', { type: 'search', status: 'complete', message: `Found ${results.length} relevant results` });

    for (const r of results) {
      emit('source', { url: r.url, title: r.title });
      sources.push(r);
    }

    emit('activity', { type: 'extract', status: 'pending', message: 'Reading the top results…' });
    emit('activity', { type: 'extract', status: 'complete', message: `Extracted content from ${sources.length} sources` });
  } else {
    emit('activity', {
      type: 'search',
      status: 'error',
      message: 'No search key set. Answering directly from the model, without web sources.',
    });
  }

  emit('activity', { type: 'synthesis', status: 'pending', message: 'Composing the answer…' });
  const text = await synthesize({
    query,
    learnings: sources.map((s) => `From ${s.url}:\n${s.content}`),
    sources,
    model,
    emit,
    signal,
    style: 'concise',
  });
  emit('activity', { type: 'synthesis', status: 'complete', message: 'Answer ready' });

  return { text, sources };
}

// --- Deep research: iterative loop with gap analysis -----------------------

async function deepResearch({ query, model, tavilyKey, emit, signal, maxDepth }) {
  if (!hasSearch(tavilyKey)) {
    throw new ResearchError(
      'Deep Research needs a web search key. Add a Tavily API key in Settings, or use Search mode for a direct answer.'
    );
  }

  const seenUrls = new Set();
  const allSources = [];
  const learnings = [];

  emit('activity', { type: 'analyze', status: 'pending', message: 'Planning the research…' });
  let queries = await planQueries({ query, model, signal });
  emit('activity', {
    type: 'analyze',
    status: 'complete',
    message: `Starting with ${queries.length} search ${queries.length === 1 ? 'query' : 'queries'}`,
  });

  let progress = 0;
  const step = Math.max(1, Math.floor(80 / maxDepth));

  for (let depth = 1; depth <= maxDepth; depth++) {
    if (signal?.aborted) break;
    emit('progress', { depth, maxDepth, percent: progress });

    const freshSources = [];
    for (const q of queries) {
      if (signal?.aborted) break;
      emit('activity', { type: 'search', status: 'pending', message: `[Depth ${depth}] Searching: "${truncate(q, 50)}"` });
      let results = [];
      try {
        results = await webSearch(q, { apiKey: tavilyKey, maxResults: 4, signal });
      } catch (err) {
        emit('activity', { type: 'search', status: 'error', message: `Search failed: ${err.message}` });
        continue;
      }
      emit('activity', { type: 'search', status: 'complete', message: `Found ${results.length} results` });

      for (const r of results) {
        if (seenUrls.has(r.url)) continue;
        seenUrls.add(r.url);
        emit('source', { url: r.url, title: r.title });
        emit('activity', { type: 'extract', status: 'complete', message: `Extracted from ${hostname(r.url)}` });
        freshSources.push(r);
        allSources.push(r);
      }
    }

    progress = Math.min(85, progress + step);
    emit('progress', { depth, maxDepth, percent: progress });

    if (freshSources.length === 0) {
      emit('activity', { type: 'analyze', status: 'complete', message: `Depth ${depth}: no new sources found` });
      break;
    }

    emit('activity', { type: 'analyze', status: 'pending', message: `Analyzing ${freshSources.length} new sources…` });
    const analysis = await analyzeFindings({ query, sources: freshSources, priorLearnings: learnings, model, signal });
    for (const l of analysis.learnings) learnings.push(l);
    emit('activity', {
      type: 'analyze',
      status: 'complete',
      message: `Depth ${depth}: ${analysis.learnings.length} insights, ${analysis.gaps.length} open questions`,
    });

    if (analysis.gaps.length === 0 || depth === maxDepth) break;
    queries = analysis.followUpQueries.slice(0, 3);
    if (queries.length === 0) break;
  }

  emit('progress', { depth: maxDepth, maxDepth, percent: 90 });
  emit('activity', { type: 'synthesis', status: 'pending', message: 'Synthesizing the final report…' });
  const text = await synthesize({ query, learnings, sources: allSources, model, emit, signal, style: 'report' });
  emit('progress', { depth: maxDepth, maxDepth, percent: 100 });
  emit('activity', { type: 'synthesis', status: 'complete', message: 'Research complete' });

  return { text, sources: allSources };
}

// --- LLM steps -------------------------------------------------------------

async function planQueries({ query, model, signal }) {
  const raw = await completeText({
    ...model,
    signal,
    system:
      'You plan web research. Given a topic, output 3 focused search queries that together cover it well. ' +
      'Reply with ONLY a JSON array of strings, no prose.',
    messages: [{ role: 'user', content: query }],
  });
  const parsed = parseJson(raw);
  const queries = Array.isArray(parsed) ? parsed.filter((q) => typeof q === 'string') : [];
  return queries.length ? queries.slice(0, 3) : [query];
}

async function analyzeFindings({ query, sources, priorLearnings, model, signal }) {
  const corpus = sources.map((s, i) => `[Source ${i + 1}] ${s.url}\n${s.content}`).join('\n\n');
  const raw = await completeText({
    ...model,
    signal,
    system:
      'You are a research analyst. Read the sources and extract what is relevant to the research goal. ' +
      'Reply with ONLY a JSON object of the form ' +
      '{"learnings": string[], "gaps": string[], "followUpQueries": string[]}. ' +
      '"learnings" are concise factual takeaways, "gaps" are questions still unanswered, ' +
      '"followUpQueries" are up to 3 new search queries that would close those gaps. ' +
      'If nothing important is missing, return empty arrays for gaps and followUpQueries.',
    messages: [
      {
        role: 'user',
        content:
          `Research goal: ${query}\n\n` +
          (priorLearnings.length ? `Already known:\n- ${priorLearnings.join('\n- ')}\n\n` : '') +
          `New sources:\n${corpus}`,
      },
    ],
  });
  const parsed = parseJson(raw) || {};
  return {
    learnings: asStringArray(parsed.learnings),
    gaps: asStringArray(parsed.gaps),
    followUpQueries: asStringArray(parsed.followUpQueries),
  };
}

// Streams the final answer, emitting text-delta events as tokens arrive.
async function synthesize({ query, learnings, sources, model, emit, signal, style }) {
  const numbered = sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}`).join('\n');
  const system =
    style === 'report'
      ? 'You are a research analyst writing a thorough, well-structured report in Markdown. ' +
        'Use headings, and cite sources inline with bracketed numbers like [1] that map to the source list. ' +
        'Be specific and grounded in the provided findings; do not invent facts or citations.'
      : 'You answer questions clearly and concisely in Markdown, grounded in the provided sources. ' +
        'Cite sources inline with bracketed numbers like [1]. Do not invent facts or citations.';

  const context = learnings.length
    ? `Findings:\n- ${learnings.join('\n- ')}\n\nSources:\n${numbered}`
    : 'No web sources were available; answer from your own knowledge and say so briefly.';

  let text = '';
  for await (const chunk of streamText({
    ...model,
    signal,
    system,
    messages: [{ role: 'user', content: `Question: ${query}\n\n${context}` }],
  })) {
    text += chunk;
    emit('text-delta', { delta: chunk });
  }
  return text.trim();
}

// --- Small helpers ---------------------------------------------------------

function parseJson(raw) {
  if (!raw) return null;
  // Models sometimes wrap JSON in ```json fences or add a sentence around it.
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : raw;
  const start = body.search(/[[{]/);
  if (start === -1) return null;
  const end = Math.max(body.lastIndexOf(']'), body.lastIndexOf('}'));
  try {
    return JSON.parse(body.slice(start, end + 1));
  } catch {
    return null;
  }
}

function asStringArray(v) {
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : [];
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

function hostname(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export class ResearchError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ResearchError';
  }
}
