<div align="center">

# Deep Agentic Research

**An autonomous AI research engine that searches, extracts, analyzes, and synthesizes information from the web in real-time.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black)](https://tc39.es/ecma262/)
[![CSS3](https://img.shields.io/badge/CSS3-Modern-1572B6?logo=css3)](https://www.w3.org/Style/CSS/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)

<br/>

![Deep Agentic Research](docs/screenshots/hero-dark.png)

</div>

---

## Demo

A live run — asking a question, watching the research activity stream in real time, and reading the synthesized answer with cited sources:

![Deep Agentic Research demo](docs/screenshots/demo.gif)

---

## Overview

Deep Agentic Research is a full-stack, research-first AI interface built for autonomous information discovery. It orchestrates multiple AI models across providers to perform multi-depth web research — searching, extracting, reasoning, and synthesizing comprehensive analyses in real time.

Unlike simple chatbots, it runs a **multi-step agentic loop**: generating search queries, crawling sources, extracting relevant data, analyzing findings at each depth level, and producing structured research reports — all while streaming progress updates to the user.

### Key Capabilities

- **Multi-depth research** — Configurable-depth search → extract → analyze loops that iteratively refine knowledge
- **Multi-provider AI routing** — Supports OpenAI, Google (Gemini), Anthropic, DeepSeek, Together AI, OpenRouter, local models via Ollama, and custom OpenAI-compatible providers
- **Real-time activity streaming** — Watch the research process unfold with live activity feeds and progress tracking
- **Dual-mode interface** — Quick search for rapid answers, Deep Research for comprehensive multi-source analysis
- **Dynamic API key management** — Configure multiple AI provider keys through the UI, stored securely in browser
- **Persistent chat history** — SQLite-backed storage with full conversation management
- **Dark/Light themes** — Full design system with smooth theme transitions
- **Keyboard-first UX** — `⌘K` to focus, `⌘⇧N` for new chat, `Esc` to dismiss panels

---

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/settings-modal.png" alt="API Key Management" />
      <p align="center"><em>Dynamic API Key Management — Configure any AI provider</em></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/research-in-progress.png" alt="Research In Progress" />
      <p align="center"><em>Live Research Activity Panel — Real-time search & extraction</em></p>
    </td>
  </tr>
  <tr>
    <td colspan="2">
      <img src="docs/screenshots/research-complete.png" alt="Completed Research" />
      <p align="center"><em>Completed Deep Research — Comprehensive analysis with cited sources</em></p>
    </td>
  </tr>
</table>

---

## Architecture

```
deep-agentic-research/
├── index.html              # Main app shell — sidebar, chat, research panel
├── css/
│   ├── styles.css          # Design system — tokens, layout, themes
│   ├── components.css      # Component styles — buttons, modals, cards
│   └── animations.css      # Keyframe animations & transitions
├── js/
│   └── app.js              # Frontend — state, providers, SSE research client
├── server/                 # Backend API (Node.js / Express)
│   ├── index.js            # Entry point — static serving + route mounting
│   ├── ai/
│   │   └── providers.js    # Multi-provider model router (OpenAI/Anthropic/Google/local)
│   ├── tools/
│   │   ├── search.js       # Web search + extraction (Tavily)
│   │   └── deep-research.js # Search + deep-research orchestration loop
│   ├── routes/
│   │   ├── chat.js         # POST /api/chat — SSE streaming
│   │   └── chats.js        # Chat history CRUD
│   ├── db/
│   │   └── index.js        # SQLite schema + connection (better-sqlite3)
│   └── lib/
│       └── sse.js          # Server-Sent Events helper
└── docs/
    └── screenshots/        # Documentation assets
```

### System Architecture

```mermaid
graph TB
    subgraph Client["Frontend (Vanilla JS)"]
        UI["Chat Interface"]
        Settings["API Key Manager"]
        Panel["Research Activity Panel"]
        Mode["Search / Deep Research Toggle"]
    end

    subgraph Server["Backend (Express.js)"]
        Router["API Router"]
        AIRouter["AI Provider Router"]
        subgraph Tools["Agentic Tools"]
            Search["Web Search"]
            Extract["Content Extraction"]
            DR["Deep Research Loop"]
        end
        DB["SQLite + Drizzle ORM"]
    end

    subgraph Providers["AI Providers"]
        OAI["OpenAI\nGPT-4o, o3-mini"]
        GEM["Google\nGemini 2.5 Pro"]
        ANT["Anthropic\nClaude 4 Sonnet"]
        DS["DeepSeek\nDeepSeek R1"]
        TG["Together AI\nLlama 3.1 405B"]
        OR["OpenRouter\nAny Model"]
    end

    UI -->|"SSE Stream"| Router
    Settings -->|"API Keys (Headers)"| Router
    Mode -->|"mode: search|deep-research"| Router
    Router --> AIRouter
    Router --> Tools
    Router --> DB
    AIRouter --> OAI
    AIRouter --> GEM
    AIRouter --> ANT
    AIRouter --> DS
    AIRouter --> TG
    AIRouter --> OR
    DR -->|"Iterative Loop"| Search
    DR -->|"Per-Source"| Extract
    Panel <-->|"Activity Stream"| Router
```

### Deep Research Flow

```mermaid
graph LR
    A["User Query"] --> B["Generate Search Queries"]
    B --> C["Web Search"]
    C --> D["Extract Content"]
    D --> E["Analyze & Reason"]
    E --> F{"Knowledge\nGaps?"}
    F -->|"Yes"| G["Refine Queries"]
    G --> C
    F -->|"No / Max Depth"| H["Synthesize Report"]
    H --> I["Stream to Client"]

    style A fill:#6366f1,color:#fff
    style H fill:#22c55e,color:#fff
    style I fill:#8b5cf6,color:#fff
```

---

## Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- [Node.js](https://nodejs.org/) 18+
- At least one AI provider API key

### Quick Start

```bash
# Clone the repository
git clone https://github.com/abhati27/deep-agentic-research.git
cd deep-agentic-research

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Start the server
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Configuration

### API Keys

Configure AI providers through the **Settings** modal (gear icon in the header) or via environment variables:

```env
# .env
TAVILY_API_KEY=tvly-...   # web search (required for Deep Research)
OPENAI_API_KEY=sk-...
GOOGLE_API_KEY=AIza...
ANTHROPIC_API_KEY=sk-ant-...
DEEPSEEK_API_KEY=sk-...
TOGETHER_API_KEY=tg-...
OPENROUTER_API_KEY=sk-or-...
```

Keys set in the UI (stored in `localStorage`) take priority over environment variables. Web search uses [Tavily](https://tavily.com); without a Tavily key, **Search** mode answers directly from the model and **Deep Research** is disabled.

### Supported Models

| Provider | Router Models | Reasoning Models |
|---|---|---|
| **OpenAI** | GPT-4o, GPT-4o Mini | o3-mini |
| **Google** | Gemini 2.5 Pro, Gemini 2.5 Flash | — |
| **Anthropic** | Claude Sonnet 5, Claude Haiku 4.5 | Claude Opus 4.8 |
| **DeepSeek** | DeepSeek V3 | DeepSeek R1 |
| **Together AI** | Llama 3.3 70B, Qwen 2.5 72B | — |
| **OpenRouter** | Auto (any model) | — |
| **Local (Ollama)** | Any pulled model | Any pulled model |

Local models run through [Ollama](https://ollama.com)'s OpenAI-compatible endpoint and need no API key. Custom OpenAI-compatible providers can be added dynamically through the UI.

---

## Features

### Research Modes

| Mode | Description | Use Case |
|---|---|---|
| **Search** | Single-pass search → extract → respond | Quick questions, fact-checking |
| **Deep Research** | Multi-depth iterative research loop | Comprehensive analysis, literature reviews |

### Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `⌘/Ctrl + K` | Focus chat input |
| `⌘/Ctrl + Shift + N` | New chat |
| `Enter` | Send message |
| `Shift + Enter` | New line in message |
| `Escape` | Close panels / modals |

### Design System

The UI is built on a comprehensive CSS design system with:

- **CSS Custom Properties** — 60+ design tokens for colors, spacing, typography
- **Dark/Light themes** — Full theme support with system preference detection
- **Responsive layout** — Three-panel → two-panel → single-panel breakpoints
- **Micro-animations** — Message entrance, skeleton loading, pulse effects, streaming cursor
- **`prefers-reduced-motion`** — Accessible animation handling

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Vanilla HTML/CSS/JS (zero framework dependencies) |
| **Typography** | Inter + JetBrains Mono (Google Fonts) |
| **Backend** | Node.js + Express.js |
| **AI Integration** | Native `fetch` to each provider's API (OpenAI-compatible, Anthropic Messages, Gemini) |
| **Web Search** | Tavily API |
| **Database** | SQLite (`better-sqlite3`) |
| **Streaming** | Server-Sent Events (SSE) |

Dependencies are kept deliberately minimal — just `express` and `better-sqlite3`; every provider and search call goes through the built-in `fetch`.

---

## Roadmap

- [x] Multi-provider AI model routing
- [x] Dynamic API key management UI
- [x] Search and Deep Research modes
- [x] Real-time research activity panel
- [x] Dark / Light theme support
- [x] Responsive design
- [x] Backend API with AI integration
- [x] Persistent chat history (SQLite)
- [ ] Document/report export (PDF, Markdown)
- [ ] Authentication & multi-user support
- [ ] RAG integration for local document analysis
- [ ] Plugin system for custom tools

---

## Contributing

Contributions are welcome. Please open an issue first to discuss what you'd like to change.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <strong>Built with precision for the future of autonomous research.</strong>
</div>
