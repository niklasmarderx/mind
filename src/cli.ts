#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { homedir } from 'os';
import { join } from 'path';

const DEFAULT_DIR = process.env.GLOW_NOTES_DIR ?? join(homedir(), 'notes', 'research');
const DEFAULT_PORT = parseInt(process.env.MIND_PORT ?? '7000', 10);

const program = new Command();

program
  .name('mind')
  .description(chalk.cyan('mind') + ' — local semantic memory for your AI ecosystem')
  .version('0.1.0');

program
  .command('index')
  .description('Index all markdown notes with Ollama embeddings')
  .option('-d, --dir <path>', 'notes directory', DEFAULT_DIR)
  .action(async (opts: { dir: string }) => {
    const { indexDir } = await import('./indexer.js');
    const spinner = ora(`Indexing notes in ${opts.dir}…`).start();
    let done = 0;
    try {
      const result = await indexDir(opts.dir, (current, total, path) => {
        done = current;
        spinner.text = `Indexing ${current}/${total}: ${path.split('/').pop()}`;
      });
      spinner.succeed(
        `Done — ${chalk.green(result.indexed)} indexed, ${result.skipped} skipped, ${result.deleted} removed`
      );
    } catch (e) {
      spinner.fail(String(e));
      process.exit(1);
    }
  });

program
  .command('search <query>')
  .description('Semantically search your indexed notes')
  .option('-n, --limit <n>', 'max results', '5')
  .action(async (query: string, opts: { limit: string }) => {
    const { search } = await import('./search.js');
    const spinner = ora(`Searching: ${chalk.cyan(query)}`).start();
    try {
      const results = await search(query, parseInt(opts.limit, 10));
      spinner.stop();
      if (results.length === 0) {
        console.log(chalk.yellow('No results found. Run `mind index` first.'));
        return;
      }
      const width = process.stdout.columns ?? 80;
      console.log('\n' + chalk.dim('─'.repeat(width)));
      console.log(chalk.bold.cyan('  Results for: ') + chalk.bold.white(query));
      console.log(chalk.dim('─'.repeat(width)));
      for (const r of results) {
        const score = (r.score * 100).toFixed(1);
        const color = r.score > 0.85 ? chalk.green : r.score > 0.7 ? chalk.yellow : chalk.dim;
        console.log(`\n  ${color(`${score}%`)}  ${chalk.bold(r.title)}`);
        console.log(`  ${chalk.dim(r.path)}`);
        console.log(`  ${r.excerpt}`);
      }
      console.log('\n' + chalk.dim('─'.repeat(width)) + '\n');
    } catch (e) {
      spinner.fail(String(e));
      process.exit(1);
    }
  });

program
  .command('serve')
  .description('Start REST API + MCP server')
  .option('-p, --port <n>', 'HTTP port', String(DEFAULT_PORT))
  .option('-d, --dir <path>', 'notes directory', DEFAULT_DIR)
  .option('--mcp', 'run as MCP server over stdio instead of HTTP')
  .action(async (opts: { port: string; dir: string; mcp: boolean }) => {
    if (opts.mcp) {
      const { startMcp } = await import('./mcp.js');
      await startMcp();
      return;
    }
    const { createServer } = await import('./server.js');
    const { watchDir } = await import('./watch.js');
    const port = parseInt(opts.port, 10);
    const app = createServer(opts.dir);
    app.listen(port, () => {
      console.log(chalk.cyan(`mind`) + ` REST API running on http://localhost:${port}`);
      console.log(chalk.dim(`  POST /search  POST /index  GET /status  GET /notes`));
    });
    watchDir(opts.dir);
  });

program
  .command('watch')
  .description('Watch notes directory and auto-reindex on changes')
  .option('-d, --dir <path>', 'notes directory', DEFAULT_DIR)
  .action(async (opts: { dir: string }) => {
    const { watchDir } = await import('./watch.js');
    console.log(chalk.cyan('mind') + ' watching for changes…');
    watchDir(opts.dir);
    await new Promise(() => {}); // keep alive
  });

program
  .command('status')
  .description('Show index statistics')
  .action(async () => {
    const { getStats } = await import('./store.js');
    const { count, lastIndexed } = getStats();
    console.log(chalk.cyan('mind') + ' index status:');
    console.log(`  Notes indexed: ${chalk.bold(count)}`);
    console.log(`  Last indexed:  ${chalk.bold(lastIndexed ?? 'never')}`);
  });

program.parse();
