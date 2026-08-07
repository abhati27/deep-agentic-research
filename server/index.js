// Deep Agentic Research — server entry point.
// Serves the static frontend and the research API (SSE chat + history).

import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

import { initDb } from './db/index.js';
import { chatRouter, ENV_KEYS } from './routes/chat.js';
import { chatsRouter } from './routes/chats.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DATABASE_PATH || join(ROOT, 'data', 'research.db');

await initDb(DB_PATH);

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Lets the frontend know which providers the host has keys for, so a visitor
// can use the app with no keys of their own when the owner supplies one.
app.get('/api/config', (_req, res) => {
  const serverProviders = Object.keys(ENV_KEYS).filter((id) => !!process.env[ENV_KEYS[id]]);
  res.json({ serverProviders, search: !!process.env.TAVILY_API_KEY });
});

app.use('/api', chatRouter);
app.use('/api', chatsRouter);

// Static frontend (index.html, css/, js/).
app.use(express.static(ROOT, { extensions: ['html'] }));

app.listen(PORT, () => {
  console.log(`Deep Agentic Research running at http://localhost:${PORT}`);
});
