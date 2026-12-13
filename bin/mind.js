#!/usr/bin/env node
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { spawnSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const cli = join(__dirname, '..', 'dist', 'cli.js');
const result = spawnSync(
  process.execPath,
  ['--experimental-sqlite', '--no-warnings', cli, ...process.argv.slice(2)],
  { stdio: 'inherit' }
);
process.exit(result.status ?? 0);
