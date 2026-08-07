// The research agent, modeled as a LangGraph state machine.
//
//        ┌── no search key ──────────────┐
//   START → plan → search → analyze ──────┴──► synthesize → END
//                    ▲          │
//                    └── gaps remain (deep research) ──┘
//
// Nodes read their runtime dependencies (the SSE `emit` callback, the abort
// signal, the web-search key, and the resolved model) from `config.configurable`
// so the compiled graph can be reused across requests. Everything observable is
// streamed out through `emit(event, data)`.

import { StateGraph, Annotation, START, END } from '@langchain/langgraph';
import { streamText, completeText } from '../ai/providers.js';
import { webSearch, hasSearch } from '../tools/search.js';

const replace = (_, y) => y;
const concat = (x, y) => x.concat(y);

const ResearchState = Annotation.Root({
  // Inputs.
  query: Annotation(),
  mode: Annotation(),
  maxDepth: Annotation(),
  // Working state.
  queries: Annotation({ default: () => [], reducer: replace }),
  depth: Annotation({ default: () => 0, reducer: replace }),
  learnings: Annotation({ default: () => [], reducer: concat }),
  sources: Annotation({ default: () => [], reducer: concat }),
  seenUrls: Annotation({ default: () => [], reducer: concat }),
  freshSources: Annotation({ default: () => [], reducer: replace }),
  gaps: Annotation({ default: () => [], reducer: replace }),
  answer: Annotation({ default: () => '', reducer: replace }),
});

// --- Nodes ------------------------------------------------------------------

async function planNode(state, config) {
  const { emit, model, signal, tavilyKey } = config.configurable;
  ensureLive(signal);

  if (state.mode === 'deep-research' && !hasSearch(tavilyKey)) {
    throw new ResearchError(
      'Deep Research needs a web search key. Add a Tavily API key in Settings, or use Search mode for a direct answer.'
    );
  }

  if (state.mode === 'deep-research') {
    emit('activity', { type: 'analyze', status: 'pending', message: 'Planning the research…' });
    const queries = await planQueries(state.query, model, signal);
    emit('activity', {
      type: 'analyze',
      status: 'complete',
      message: `Starting with ${queries.length} search ${queries.length === 1 ? 'query' : 'queries'}`,
    });
    return { queries, depth: 0 };
  }

  // Search mode: a single pass over the raw question.
  if (!hasSearch(tavilyKey)) {
    emit('activity', {
      type: 'search',
      status: 'error',
      message: 'No search key set. Answering directly from the model, without web sources.',
    });
  }
  return { queries: [state.query], depth: 0 };
}

async function searchNode(state, config) {
  const { emit, tavilyKey, signal } = config.configurable;
  ensureLive(signal);

  const depth = state.depth + 1;
  const isDeep = state.mode === 'deep-research';
  emit('progress', { depth, maxDepth: state.maxDepth, percent: progressFor(depth, state.maxDepth) });

  const seen = new Set(state.seenUrls);
  const fresh = [];
  const newUrls = [];

  for (const q of state.queries) {
    ensureLive(signal);
    emit('activity', {
      type: 'search',
      status: 'pending',
      message: isDeep ? `[Depth ${depth}] Searching: "${truncate(q, 50)}"` : `Searching for "${truncate(q, 60)}"`,
    });
    let results = [];
    try {
      results = await webSearch(q, { apiKey: tavilyKey, maxResults: isDeep ? 4 : 5, signal });
    } catch (err) {
      emit('activity', { type: 'search', status: 'error', message: `Search failed: ${err.message}` });
      continue;
    }
    emit('activity', { type: 'search', status: 'complete', message: `Found ${results.length} relevant results` });

    for (const r of results) {
      if (seen.has(r.url)) continue;
      seen.add(r.url);
      newUrls.push(r.url);
      emit('source', { url: r.url, title: r.title });
      emit('activity', { type: 'extract', status: 'complete', message: `Extracted from ${hostname(r.url)}` });
      fresh.push(r);
    }
  }

  return { depth, freshSources: fresh, sources: fresh, seenUrls: newUrls };
}

async function analyzeNode(state, config) {
  const { emit, model, signal } = config.configurable;
  ensureLive(signal);

  if (state.freshSources.length === 0) {
    emit('activity', { type: 'analyze', status: 'complete', message: `Depth ${state.depth}: no new sources found` });
    return { gaps: [] };
  }

  // Search mode does a single extract-and-answer pass; no gap analysis.
  if (state.mode !== 'deep-research') {
    emit('activity', { type: 'extract', status: 'complete', message: `Read ${state.freshSources.length} sources` });
    return { gaps: [] };
  }

  emit('activity', { type: 'analyze', status: 'pending', message: `Analyzing ${state.freshSources.length} new sources…` });
  const analysis = await analyzeFindings(state.query, state.freshSources, state.learnings, model, signal);
  emit('activity', {
    type: 'analyze',
    status: 'complete',
    message: `Depth ${state.depth}: ${analysis.learnings.length} insights, ${analysis.gaps.length} open questions`,
  });

  return { learnings: analysis.learnings, gaps: analysis.gaps, queries: analysis.followUpQueries };
}

async function synthesizeNode(state, config) {
  const { emit, model, signal } = config.configurable;
  ensureLive(signal);

  emit('progress', { depth: state.maxDepth, maxDepth: state.maxDepth, percent: 92 });
  emit('activity', {
    type: 'synthesis',
    status: 'pending',
    message: state.mode === 'deep-research' ? 'Synthesizing the final report…' : 'Composing the answer…',
  });

  const style = state.mode === 'deep-research' ? 'report' : 'concise';
  const answer = await synthesize(state.query, state.learnings, state.sources, model, emit, signal, style);

  emit('progress', { depth: state.maxDepth, maxDepth: state.maxDepth, percent: 100 });
  emit('activity', {
    type: 'synthesis',
    status: 'complete',
    message: state.mode === 'deep-research' ? 'Research complete' : 'Answer ready',
  });
  return { answer };
}

// --- Routing ----------------------------------------------------------------

function afterPlan(state, config) {
  return hasSearch(config.configurable.tavilyKey) ? 'search' : 'synthesize';
}

function afterAnalyze(state) {
  if (state.mode !== 'deep-research') return 'synthesize';
  if (!state.gaps || state.gaps.length === 0) return 'synthesize';
  if (state.depth >= state.maxDepth) return 'synthesize';
  if (!state.queries || state.queries.length === 0) return 'synthesize';
  return 'search';
}

// --- Compiled graph (built once, reused per request) ------------------------

const graph = new StateGraph(ResearchState)
  .addNode('plan', planNode)
  .addNode('search', searchNode)
  .addNode('analyze', analyzeNode)
  .addNode('synthesize', synthesizeNode)
  .addEdge(START, 'plan')
  .addConditionalEdges('plan', afterPlan, { search: 'search', synthesize: 'synthesize' })
  .addEdge('search', 'analyze')
  .addConditionalEdges('analyze', afterAnalyze, { search: 'search', synthesize: 'synthesize' })
  .addEdge('synthesize', END)
  .compile();

// Public entry point. Signature is unchanged from the previous hand-rolled
// loop so the route layer doesn't care that a graph now runs underneath.
export async function runResearch({ query, mode, model, tavilyKey, emit, signal, maxDepth = 4 }) {
  const result = await graph.invoke(
    { query, mode, maxDepth },
    {
      configurable: { emit, signal, tavilyKey, model },
      // Head-room for the deepest loop: plan + maxDepth×(search+analyze) + synth.
      recursionLimit: 6 + maxDepth * 4,
    }
  );
  return { text: result.answer, sources: result.sources };
}

// --- LLM steps --------------------------------------------------------------

async function planQueries(query, model, signal) {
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

async function analyzeFindings(query, sources, priorLearnings, model, signal) {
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
    followUpQueries: asStringArray(parsed.followUpQueries).slice(0, 3),
  };
}

// Streams the final answer, emitting text-delta events as tokens arrive.
async function synthesize(query, learnings, sources, model, emit, signal, style) {
  const numbered = sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}`).join('\n');
  const system =
    style === 'report'
      ? 'You are a research analyst writing a thorough, well-structured report in Markdown. ' +
        'Use headings, and cite sources inline with bracketed numbers like [1] that map to the source list. ' +
        'Be specific and grounded in the provided findings; do not invent facts or citations.'
      : 'You answer questions clearly and concisely in Markdown, grounded in the provided sources. ' +
        'Cite sources inline with bracketed numbers like [1]. Do not invent facts or citations.';

  // Keep the synthesis prompt small so it stays under free-tier per-minute
  // token limits. In deep research the learnings are already a short digest;
  // in search mode we cap how much raw source text goes in.
  const context = learnings.length
    ? `Findings:\n- ${learnings.join('\n- ')}\n\nSources:\n${numbered}`
    : sources.length
    ? `Sources:\n${sources
        .slice(0, 6)
        .map((s, i) => `[${i + 1}] ${s.title}\n${s.content.slice(0, 1200)}`)
        .join('\n\n')}`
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

// --- Helpers ----------------------------------------------------------------

function ensureLive(signal) {
  if (signal?.aborted) {
    const err = new Error('Aborted');
    err.name = 'AbortError';
    throw err;
  }
}

function progressFor(depth, maxDepth) {
  return Math.min(85, Math.round((depth / (maxDepth + 1)) * 85));
}

function parseJson(raw) {
  if (!raw) return null;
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
