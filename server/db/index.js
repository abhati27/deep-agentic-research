// SQLite-backed persistence for chats, messages, and the research trail
// (activities + sources) so a conversation can be replayed after a reload.
//
// The connection is created lazily and, if it can't be opened for any reason
// (including a host where the native module won't load), the app degrades to a
// no-op store rather than failing to boot. History simply won't persist.

import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    mode TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sources (
    id TEXT PRIMARY KEY,
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    title TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id);
  CREATE INDEX IF NOT EXISTS idx_activities_message ON activities(message_id);
  CREATE INDEX IF NOT EXISTS idx_sources_message ON sources(message_id);
`;

let db = null;

export async function initDb(path) {
  try {
    // Imported dynamically so a host that can't load the native binding still
    // boots (with persistence disabled) instead of crashing at startup.
    const { default: Database } = await import('better-sqlite3');
    mkdirSync(dirname(path), { recursive: true });
    db = new Database(path);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.exec(SCHEMA);
    console.log(`[db] SQLite ready at ${path}`);
  } catch (err) {
    console.warn(`[db] could not open database — history will not persist: ${err.message}`);
    db = null;
  }
}

const now = () => Date.now();

export function createChat(title) {
  const id = randomUUID();
  const ts = now();
  if (db) {
    db.prepare('INSERT INTO chats (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)').run(
      id,
      title,
      ts,
      ts
    );
  }
  return { id, title, created_at: ts, updated_at: ts };
}

export function touchChat(chatId) {
  if (db) db.prepare('UPDATE chats SET updated_at = ? WHERE id = ?').run(now(), chatId);
}

export function addMessage(chatId, role, content, mode) {
  const id = randomUUID();
  if (db) {
    db.prepare(
      'INSERT INTO messages (id, chat_id, role, content, mode, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, chatId, role, content, mode || null, now());
  }
  return id;
}

export function saveResearchTrail(messageId, activities, sources) {
  if (!db) return;
  const insertActivity = db.prepare(
    'INSERT INTO activities (id, message_id, type, status, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertSource = db.prepare(
    'INSERT INTO sources (id, message_id, url, title, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const ts = now();
  const tx = db.transaction(() => {
    for (const a of activities) {
      insertActivity.run(randomUUID(), messageId, a.type, a.status, a.message, ts);
    }
    for (const s of sources) {
      insertSource.run(randomUUID(), messageId, s.url, s.title, ts);
    }
  });
  tx();
}

export function listChats() {
  if (!db) return [];
  return db.prepare('SELECT id, title, created_at, updated_at FROM chats ORDER BY updated_at DESC').all();
}

export function getChat(chatId) {
  if (!db) return null;
  const chat = db.prepare('SELECT id, title, created_at, updated_at FROM chats WHERE id = ?').get(chatId);
  if (!chat) return null;

  const messages = db
    .prepare('SELECT id, role, content, mode, created_at FROM messages WHERE chat_id = ? ORDER BY created_at ASC')
    .all(chatId);

  for (const m of messages) {
    m.activities =
      m.role === 'assistant'
        ? db
            .prepare('SELECT type, status, message FROM activities WHERE message_id = ? ORDER BY created_at ASC')
            .all(m.id)
        : [];
    m.sources =
      m.role === 'assistant'
        ? db.prepare('SELECT url, title FROM sources WHERE message_id = ? ORDER BY created_at ASC').all(m.id)
        : [];
  }

  return { ...chat, messages };
}

export function deleteChat(chatId) {
  if (db) db.prepare('DELETE FROM chats WHERE id = ?').run(chatId);
}

export function renameChatTitle(chatId, title) {
  if (db) db.prepare('UPDATE chats SET title = ? WHERE id = ?').run(title, chatId);
}
