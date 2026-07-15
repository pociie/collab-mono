#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const projectRoot = resolve(new URL('../../..', import.meta.url).pathname);
const { environment, command } = parseArgs(process.argv.slice(2));

if (command.length === 0) {
  console.error('Usage: node config/ci/scripts/run-with-vercel-env.mjs --environment preview -- <command>');
  process.exit(1);
}

const result = runVercel(['env', 'run', '-e', environment, '--', ...command]);
if (result.error?.code === 'ENOENT') {
  console.error('Vercel CLI is not available. Install Vercel CLI or run through npx.');
  process.exit(1);
}

process.exit(result.status ?? 1);

function parseArgs(args) {
  let environment = 'preview';
  const separatorIndex = args.indexOf('--');
  const optionArgs = separatorIndex >= 0 ? args.slice(0, separatorIndex) : [];
  const command = separatorIndex >= 0 ? args.slice(separatorIndex + 1) : args;

  for (let index = 0; index < optionArgs.length; index += 1) {
    const arg = optionArgs[index];
    if ((arg === '--environment' || arg === '-e') && optionArgs[index + 1]) {
      environment = optionArgs[index + 1];
      index += 1;
    }
  }

  return { environment, command };
}

function runVercel(args) {
  return spawnSync('vercel', args, {
    cwd: projectRoot,
    stdio: 'inherit',
  });
}
