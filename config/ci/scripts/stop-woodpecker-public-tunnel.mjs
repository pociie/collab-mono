#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';

const METADATA_PATH = '.tmp/ci-woodpecker/public-tunnel.json';

function isPidRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function killPid(pid, signal = 'SIGTERM') {
  try {
    process.kill(-pid, signal);
    return true;
  } catch {
    try {
      process.kill(pid, signal);
      return true;
    } catch {
      return false;
    }
  }
}

if (!existsSync(METADATA_PATH)) {
  console.log('[stop-woodpecker-public-tunnel] no tunnel metadata found');
  process.exit(0);
}

const metadata = JSON.parse(await readFile(METADATA_PATH, 'utf8'));
if (isPidRunning(metadata.pid)) {
  killPid(metadata.pid, 'SIGTERM');
  console.log(`[stop-woodpecker-public-tunnel] SIGTERM pid=${metadata.pid}`);
} else {
  console.log('[stop-woodpecker-public-tunnel] recorded tunnel process is not running');
}

await rm(METADATA_PATH, { force: true });
console.log('[stop-woodpecker-public-tunnel] metadata removed');
