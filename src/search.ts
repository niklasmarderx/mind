import { getAllNotes } from './store.js';
import { embed } from './embed.js';

export interface SearchResult {
  path: string;
  title: string;
  score: number;
  excerpt: string;
}

function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot   += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function excerpt(content: string, maxLen = 200): string {
  const stripped = content.replace(/^#+.*/gm, '').replace(/\n+/g, ' ').trim();
  return stripped.length > maxLen ? stripped.slice(0, maxLen) + '…' : stripped;
}

export async function search(query: string, limit = 5): Promise<SearchResult[]> {
  const notes = getAllNotes();
  if (notes.length === 0) return [];

  const queryVec = await embed(query);

  return notes
    .map(n => ({ path: n.path, title: n.title, score: cosine(queryVec, n.embedding), excerpt: excerpt(n.content) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
