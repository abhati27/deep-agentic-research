// Deep Agentic Research — server entry point.
// Serves the static frontend and the research API (SSE chat + history).

import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

import { initDb } from './db/index.js';
import { chatRouter, ENV_KEYS } from './routes/chat.js';
import { chatsRouter } from './routes/chats.js';
import { freeLimit, remaining } from './lib/quota.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DATABASE_PATH || join(ROOT, 'data', 'research.db');

await initDb(DB_PATH);

const app = express();
// Behind Render/most hosts a proxy sits in front, so trust it to read the real
// client IP (used for the per-visitor free-message limit).
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Lets the frontend know which providers the host has keys for, so a visitor
// can use the app with no keys of their own when the owner supplies one.
app.get('/api/config', (req, res) => {
  const serverProviders = Object.keys(ENV_KEYS).filter((id) => !!process.env[ENV_KEYS[id]]);
  res.json({
    serverProviders,
    search: !!process.env.TAVILY_API_KEY,
    freeLimit: serverProviders.length ? freeLimit : null,
    freeRemaining: serverProviders.length ? remaining(req.ip) : null,
  });
});

app.use('/api', chatRouter);
app.use('/api', chatsRouter);

// Static frontend (index.html, css/, js/).
app.use(express.static(ROOT, { extensions: ['html'] }));

app.listen(PORT, () => {
  console.log(`Deep Agentic Research running at http://localhost:${PORT}`);
});
