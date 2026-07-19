#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const separatorIndex = process.argv.indexOf('--');
const commandArgs =
  separatorIndex >= 0 ? process.argv.slice(separatorIndex + 1) : process.argv.slice(2);

if (commandArgs.length === 0) {
  console.error(
    '[run-smoke-command] Usage: node config/cicd/scripts/local-smoke/run-smoke-command.mjs -- <command> [args...]',
  );
  process.exit(1);
}

const [command, ...args] = commandArgs;
const result = spawnSync(command, args, {
  cwd: process.cwd(),
  env: process.env,
  encoding: 'utf8',
  shell: false,
  stdio: ['inherit', 'pipe', 'pipe'],
});

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);

if (result.error) {
  throw result.error;
}

const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
if (/"ok"\s*:\s*false/.test(output)) {
  console.error('[run-smoke-command] structured smoke output included "ok": false');
  process.exit(1);
}

const jsonCandidates = output
  .split(/\r?\n/)
  .map(line => line.trim())
  .filter(line => line.startsWith('{') && line.endsWith('}'));

for (const candidate of jsonCandidates) {
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && parsed.ok === false) {
      console.error('[run-smoke-command] structured smoke result reported ok:false');
      process.exit(1);
    }
  } catch {
    // Ignore non-JSON diagnostic lines that happen to use braces.
  }
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log('[run-smoke-command] ok');
