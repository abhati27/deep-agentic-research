<div align="center">

# Deep Agentic Research

**Ask a question. Watch a team of AI agents search the web, read what they find, and write you a cited answer in real time.**

[![License: MIT](https://img.shields.io/badge/License-MIT-6366f1.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Vanilla JS](https://img.shields.io/badge/Frontend-Vanilla%20JS-f7df1e?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![No build step](https://img.shields.io/badge/Build%20step-none-22c55e)](#quick-start)

<br/>

![Deep Agentic Research](docs/screenshots/hero-dark.png)

</div>

---

## Demo

A full run: asking a question, watching the research trail fill in live, and reading the synthesized answer with its sources.

![Deep Agentic Research demo](docs/screenshots/demo.gif)

---

## What it is

Deep Agentic Research is a research-first chat interface. Instead of answering from memory like a plain chatbot, it runs a small loop of agents that go and find things out for you: it writes search queries, reads the pages that come back, decides what it still doesn't know, searches again, and finally writes a structured answer with inline citations you can click.

You watch the whole thing happen. Every search, every source, and every reasoning step streams into a live activity panel as it runs, so the answer never feels like a black box.

It talks to whatever model you point it at: OpenAI, Google Gemini, Anthropic, DeepSeek, Together, OpenRouter, or a model running locally through Ollama. Bring one API key, or none at all if you run a local model.

## Highlights

| | |
|---|---|
| 🔎 **Two research depths** | Quick Search for a fast cited answer, or Deep Research for a multi-round investigation that keeps digging until the gaps close. |
| 🧠 **Live agent trail** | Searches, sources, and analysis stream into a side panel in real time over Server-Sent Events. No spinner-and-wait. |
| 📎 **Clickable citations** | Inline `[1]` markers jump straight to the numbered source they came from. |
| 💭 **Collapsible reasoning** | When a model shows its work, that thinking folds away into a tidy, expandable block so the answer stays clean. |
| 🔌 **Any model** | One router covers OpenAI-style APIs, Anthropic, Gemini, and keyless local models via Ollama. Add your own OpenAI-compatible endpoint from the UI. |
| 💾 **History that sticks** | Conversations and their full research trail are saved to SQLite and replay exactly when you reopen them. |
| 🌗 **Light and dark** | A full design system with theme switching, keyboard shortcuts, and reduced-motion support. |

## How it works

The research agent is a [LangGraph](https://langchain-ai.github.io/langgraphjs/) state machine. Deep Research walks the loop below until the open questions run out or it hits the depth limit; Search mode is the single-pass version of the same graph.

```mermaid
graph LR
    A["Your question"] --> B["Plan search queries"]
    B --> C["Search the web"]
    C --> D["Read and extract"]
    D --> E["Analyze findings"]
    E --> F{"Gaps left?"}
    F -->|"Yes"| G["Refine queries"]
    G --> C
    F -->|"No / max depth"| H["Write cited answer"]
    H --> I["Stream to you"]

    style A fill:#6366f1,color:#fff
    style H fill:#22c55e,color:#fff
    style I fill:#8b5cf6,color:#fff
```

Each box is a node in the graph. Nodes read their tools and the live `emit` callback from the graph's config, so as the machine runs it streams five kinds of events to the browser: `activity` (what the agent is doing), `source` (a page it found), `progress` (how deep it is), `text-delta` (the answer, token by token), and `done`.

## Quick start

You need [Node.js](https://nodejs.org/) 18 or newer and at least one AI provider key. Or skip the key entirely and run a local model with [Ollama](https://ollama.com).

```bash
git clone https://github.com/abhati27/deep-agentic-research.git
cd deep-agentic-research

npm install
cp .env.example .env        # optional: add keys here, or set them in the UI

npm start
```

Open [http://localhost:3000](http://localhost:3000) and ask something.

**No API keys handy?** Run a local model instead:

```bash
ollama pull llama3.1        # or any model you like
```

Then pick **Local (Ollama)** in the model menu. Search mode works with just a model. Deep Research additionally needs a web-search key (below).

## Deploy

The app is host-agnostic. It reads `$PORT` from the environment and needs no server-side secrets, since visitors can add their own provider and Tavily keys in the Settings panel.

### Render (one click)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/abhati27/deep-agentic-research)

This uses the bundled [`render.yaml`](render.yaml) blueprint: a free web service with a health check at `/api/health`. Sign in to Render, pick this repo, and choose the branch to deploy. First boot takes a minute, and the free tier sleeps after inactivity, so the next visit cold-starts.

### Docker (Fly.io, Railway, Cloud Run, and friends)

A [`Dockerfile`](Dockerfile) is included:

```bash
docker build -t deep-agentic-research .
docker run -p 3000:3000 deep-agentic-research
```

### A public demo where visitors need no key

Set one free-tier key on the host and the app works for everyone with zero setup. [Google Gemini](https://aistudio.google.com/apikey) is the easiest: its free tier needs no billing. In your host's environment, set:

```env
GOOGLE_API_KEY=...        # free from Google AI Studio, powers the model
TAVILY_API_KEY=...        # optional, free tier, enables Deep Research
```

On boot the app detects the host key, selects a host-backed model by default, and visitors can just start asking. The key stays server-side and is never exposed to the browser. [Groq](https://console.groq.com) is another good free option (very fast; free key, no billing).

To protect your quota, each visitor gets a small number of **free messages** on your keys (default 4 per day, set `FREE_MESSAGE_LIMIT`). After that, they're prompted to add their own key in Settings, which lifts the limit for them. A running count shows under the input.

### Good to know

- **Or bring your own key.** With no keys set, the app still runs and each visitor configures their own in Settings. Host keys and visitor keys can coexist; a visitor's own key takes priority.
- **Local models are local.** Ollama needs an Ollama server the app can reach, so the Local option isn't available on a typical cloud host. Use a hosted provider there.
- **History is ephemeral on free tiers.** SQLite lives on the instance disk, which most free plans wipe on redeploy. That's fine for a demo. Attach a persistent volume for durable history.

## Configuration

Keys can live in `.env`, or in the in-app Settings panel where they are stored in your browser's `localStorage`. UI keys win over environment variables.

```env
# .env
TAVILY_API_KEY=tvly-...   # web search, powers Deep Research
OPENAI_API_KEY=sk-...
GOOGLE_API_KEY=AIza...
ANTHROPIC_API_KEY=sk-ant-...
DEEPSEEK_API_KEY=sk-...
TOGETHER_API_KEY=tg-...
OPENROUTER_API_KEY=sk-or-...
```

**Web search** runs through [Tavily](https://tavily.com). Without a Tavily key, Search mode still answers directly from the model (and says so), while Deep Research is turned off until a key is set.

### Models

| Provider | Models |
|---|---|
| OpenAI | GPT-4o, GPT-4o Mini, o3-mini |
| Google | Gemini 3.6 Flash, Gemini 2.5 Pro |
| Anthropic | Claude Opus 4.8, Sonnet 5, Haiku 4.5 |
| DeepSeek | DeepSeek V3, DeepSeek R1 |
| Together AI | Llama 3.3 70B, Qwen 2.5 72B |
| Groq | Llama 3.3 70B, Llama 3.1 8B (very fast) |
| OpenRouter | Auto (any model it routes to) |
| Local | Any model you've pulled with Ollama |

Local models run through Ollama's OpenAI-compatible endpoint and need no key. You can also add any other OpenAI-compatible provider from the Settings panel.

## Architecture

The frontend is plain HTML, CSS, and JavaScript with no framework and no build step. The backend is a small Express app that serves the frontend and the research API. Dependencies are kept to a minimum on purpose: only `express` and `better-sqlite3`. Every model and search call goes through the built-in `fetch`.

```
deep-agentic-research/
├── index.html              App shell: sidebar, chat, research panel
├── css/                    Design system, components, animations
├── js/
│   └── app.js              Frontend: state, providers, the streaming client
├── server/
│   ├── index.js            Express entry point
│   ├── ai/providers.js     One router over OpenAI / Anthropic / Gemini / local
│   ├── graph/
│   │   └── research-graph.js  The agentic loop, as a LangGraph state machine
│   ├── tools/
│   │   └── search.js       Web search and extraction (Tavily)
│   ├── routes/
│   │   ├── chat.js         POST /api/chat, streamed over SSE
│   │   └── chats.js        History CRUD
│   ├── db/index.js         SQLite schema and queries
│   └── lib/sse.js          Server-Sent Events helper
└── docs/screenshots/       Images used in this README
```

### API

| Endpoint | What it does |
|---|---|
| `POST /api/chat` | Runs a research turn and streams the result as Server-Sent Events. |
| `GET /api/chats` | Lists saved conversations for the sidebar. |
| `GET /api/chats/:id` | Returns one conversation with its full message and research history. |
| `DELETE /api/chats/:id` | Deletes a conversation. |
| `GET /api/health` | Health check. |

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Vanilla HTML, CSS, JavaScript (no framework, no bundler) |
| Type & fonts | Inter and JetBrains Mono |
| Backend | Node.js and Express |
| Agent orchestration | LangGraph.js (`@langchain/langgraph`) |
| Model access | Native `fetch` to each provider (OpenAI-compatible, Anthropic Messages, Gemini) |
| Web search | Tavily |
| Storage | SQLite via `better-sqlite3` |
| Streaming | Server-Sent Events |

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `⌘ / Ctrl + K` | Focus the input |
| `⌘ / Ctrl + Shift + N` | New chat |
| `Enter` | Send |
| `Shift + Enter` | New line |
| `Esc` | Close panels and modals |

## Roadmap

- [x] Multi-provider model routing, including local models
- [x] Search and Deep Research modes
- [x] Live research activity panel
- [x] Streamed answers with clickable citations and collapsible reasoning
- [x] Persistent history backed by SQLite
- [ ] Export a report to PDF or Markdown
- [ ] Accounts and multi-user support
- [ ] Bring-your-own documents (RAG over local files)

## Contributing

Issues and pull requests are welcome. If you're planning a larger change, open an issue first so we can talk it through.

## License

MIT. See [LICENSE](LICENSE).
