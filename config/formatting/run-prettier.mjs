#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { qualityPaths } from '../quality/quality-paths.mjs';

const configDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(configDir, '../..');
const configPath = resolve(repoRoot, qualityPaths.formatting.config);
const ignorePath = resolve(repoRoot, qualityPaths.formatting.ignore);
const prettierBin = resolve(
  repoRoot,
  'node_modules/.bin',
  process.platform === 'win32' ? 'prettier.cmd' : 'prettier',
);

const result = spawnSync(
  prettierBin,
  ['--config', configPath, '--ignore-path', ignorePath, ...process.argv.slice(2)],
  {
    cwd: process.cwd(),
    env: {
      ...process.env,
      COLLAB_ROOT: process.env.COLLAB_ROOT ?? repoRoot,
    },
    stdio: 'inherit',
    shell: false,
  },
);

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 0);
