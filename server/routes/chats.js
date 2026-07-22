import { Router } from 'express';
import * as db from '../db/index.js';

export const chatsRouter = Router();

// Sidebar history. Grouping by day is left to the client.
chatsRouter.get('/chats', (_req, res) => {
  res.json({ chats: db.listChats() });
});

// Full transcript for one chat, including the research trail per assistant turn.
chatsRouter.get('/chats/:id', (req, res) => {
  const chat = db.getChat(req.params.id);
  if (!chat) return res.status(404).json({ error: 'Chat not found.' });
  res.json({ chat });
});

chatsRouter.delete('/chats/:id', (req, res) => {
  db.deleteChat(req.params.id);
  res.json({ ok: true });
});
