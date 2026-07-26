#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { cicdScripts } from '../../config/cicd/script-paths.mjs';

const projectRoot = resolve(new URL('../..', import.meta.url).pathname);
const result = spawnSync('node', [cicdScripts.vercel.validateEnvManifest], {
  cwd: projectRoot,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});

if (result.status !== 0) {
  console.error('Vercel env ownership fitness failed.');
  process.stderr.write(result.stderr);
  process.stderr.write(result.stdout);
  process.exit(result.status ?? 1);
}

console.log('Vercel env ownership fitness passed');
