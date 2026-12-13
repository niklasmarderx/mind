import chokidar from 'chokidar';
import { indexFile, indexDir } from './indexer.js';
import { deleteNote } from './store.js';

export function watchDir(dir: string): void {
  const watcher = chokidar.watch(dir, {
    ignored: /(^|[/\\])\../,
    persistent: true,
    ignoreInitial: true,
  });

  watcher
    .on('add', async (path: string) => {
      if (!path.endsWith('.md')) return;
      try {
        await indexFile(path);
        console.log(`[mind] indexed: ${path}`);
      } catch (e) {
        console.error(`[mind] failed to index ${path}:`, e);
      }
    })
    .on('change', async (path: string) => {
      if (!path.endsWith('.md')) return;
      try {
        await indexFile(path);
        console.log(`[mind] re-indexed: ${path}`);
      } catch (e) {
        console.error(`[mind] failed to re-index ${path}:`, e);
      }
    })
    .on('unlink', (path: string) => {
      if (!path.endsWith('.md')) return;
      deleteNote(path);
      console.log(`[mind] removed: ${path}`);
    });

  console.log(`[mind] watching ${dir}`);
}
