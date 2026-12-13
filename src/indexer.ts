import { readdir, readFile, stat } from 'fs/promises';
import { join, extname, basename } from 'path';
import { embedBatch } from './embed.js';
import { upsertNote, deleteNote, getAllNotes } from './store.js';

export interface IndexResult {
  indexed: number;
  skipped: number;
  deleted: number;
}

function extractTitle(content: string, filename: string): string {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : basename(filename, extname(filename));
}

async function scanDir(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      files.push(...await scanDir(full));
    } else if (e.isFile() && extname(e.name) === '.md') {
      files.push(full);
    }
  }
  return files;
}

export async function indexDir(
  dir: string,
  onProgress?: (current: number, total: number, path: string) => void,
): Promise<IndexResult> {
  const files = await scanDir(dir);
  const existing = new Map(getAllNotes().map(n => [n.path, n.indexed_at]));

  // Find files that need (re-)indexing
  const toIndex: { path: string; content: string; title: string }[] = [];
  let skipped = 0;

  for (const path of files) {
    const s = await stat(path);
    const modifiedAt = s.mtime.toISOString();
    const indexedAt = existing.get(path);
    if (indexedAt && indexedAt >= modifiedAt) {
      skipped++;
      continue;
    }
    const content = await readFile(path, 'utf8');
    const title = extractTitle(content, path);
    toIndex.push({ path, content, title });
  }

  // Batch embed
  const BATCH = 10;
  for (let i = 0; i < toIndex.length; i += BATCH) {
    const batch = toIndex.slice(i, i + BATCH);
    const embeddings = await embedBatch(batch.map(n => `${n.title}\n\n${n.content}`));
    for (let j = 0; j < batch.length; j++) {
      upsertNote(batch[j].path, batch[j].title, batch[j].content, embeddings[j]);
      onProgress?.(i + j + 1, toIndex.length, batch[j].path);
    }
  }

  // Delete notes whose files were removed
  const fileSet = new Set(files);
  let deleted = 0;
  for (const path of existing.keys()) {
    if (!fileSet.has(path)) {
      deleteNote(path);
      deleted++;
    }
  }

  return { indexed: toIndex.length, skipped, deleted };
}

export async function indexFile(path: string): Promise<void> {
  const content = await readFile(path, 'utf8');
  const title = extractTitle(content, path);
  const [embedding] = await embedBatch([`${title}\n\n${content}`]);
  upsertNote(path, title, content, embedding);
}
