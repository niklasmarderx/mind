import { DatabaseSync } from 'node:sqlite';
import { homedir } from 'os';
import { join } from 'path';
import { mkdirSync } from 'fs';
import { EMBEDDING_DIM } from './embed.js';

const DB_PATH = process.env.MIND_DB_PATH ?? join(homedir(), '.local', 'share', 'mind', 'mind.db');

export interface NoteRecord {
  id: number;
  path: string;
  title: string;
  content: string;
  embedding: Float32Array;
  indexed_at: string;
}

let _db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (_db) return _db;
  mkdirSync(join(homedir(), '.local', 'share', 'mind'), { recursive: true });
  _db = new DatabaseSync(DB_PATH);
  _db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      path       TEXT UNIQUE NOT NULL,
      title      TEXT NOT NULL,
      content    TEXT NOT NULL,
      embedding  BLOB NOT NULL,
      indexed_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS notes_path ON notes(path);
  `);
  return _db;
}

export function upsertNote(
  path: string,
  title: string,
  content: string,
  embedding: Float32Array,
): void {
  const db = getDb();
  const buf = Buffer.from(embedding.buffer);
  db.prepare(`
    INSERT INTO notes (path, title, content, embedding, indexed_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(path) DO UPDATE SET
      title      = excluded.title,
      content    = excluded.content,
      embedding  = excluded.embedding,
      indexed_at = excluded.indexed_at
  `).run(path, title, content, buf, new Date().toISOString());
}

export function deleteNote(path: string): void {
  getDb().prepare('DELETE FROM notes WHERE path = ?').run(path);
}

export function getAllNotes(): NoteRecord[] {
  const rows = getDb().prepare('SELECT * FROM notes').all() as {
    id: number; path: string; title: string; content: string;
    embedding: Uint8Array; indexed_at: string;
  }[];
  return rows.map(r => ({
    ...r,
    embedding: new Float32Array(r.embedding.buffer, r.embedding.byteOffset, EMBEDDING_DIM),
  }));
}

export function getStats(): { count: number; lastIndexed: string | null } {
  const db = getDb();
  const { c } = db.prepare('SELECT COUNT(*) as c FROM notes').get() as { c: number };
  const { t } = db.prepare('SELECT MAX(indexed_at) as t FROM notes').get() as { t: string | null };
  return { count: c, lastIndexed: t };
}
