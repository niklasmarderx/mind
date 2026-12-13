import express from 'express';
import { search } from './search.js';
import { getStats, getAllNotes } from './store.js';
import { indexDir } from './indexer.js';
import { homedir } from 'os';
import { join } from 'path';

const DEFAULT_NOTES_DIR = process.env.GLOW_NOTES_DIR ?? join(homedir(), 'notes', 'research');

export function createServer(notesDir = DEFAULT_NOTES_DIR) {
  const app = express();
  app.use(express.json());

  app.get('/status', (_req, res) => {
    res.json(getStats());
  });

  app.post('/search', async (req, res) => {
    const { query, limit = 5 } = req.body as { query: string; limit?: number };
    if (!query) return res.status(400).json({ error: 'query required' });
    try {
      const results = await search(query, limit);
      res.json({ results });
    } catch (e) {
      res.status(500).json({ error: String(e) });
    }
  });

  app.post('/index', async (_req, res) => {
    try {
      const result = await indexDir(notesDir);
      res.json(result);
    } catch (e) {
      res.status(500).json({ error: String(e) });
    }
  });

  app.get('/notes', (_req, res) => {
    const notes = getAllNotes().map(n => ({
      path: n.path,
      title: n.title,
      indexed_at: n.indexed_at,
    }));
    res.json({ notes });
  });

  return app;
}
