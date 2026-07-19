#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, openSync, closeSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions } from '../local-smoke/local-service-common.mjs';

const DEFAULT_TARGET_URL = 'http://127.0.0.1:8000';
const METADATA_PATH = '.tmp/ci-woodpecker/public-tunnel.json';
const LOG_PATH = '.tmp/ci-woodpecker/public-tunnel.log';
const CLOUDFLARED_URL_PATTERN = /https:\/\/[-a-z0-9]+\.trycloudflare\.com/i;

function commandPath(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

function fail(message) {
  console.error(`[start-woodpecker-public-tunnel] ${message}`);
  process.exit(1);
}

function isPidRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function readMetadata() {
  if (!existsSync(METADATA_PATH)) return null;
  return JSON.parse(await readFile(METADATA_PATH, 'utf8'));
}

async function waitForCloudflaredUrl(logPath, timeoutMs) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (existsSync(logPath)) {
      const log = await readFile(logPath, 'utf8');
      const match = log.match(CLOUDFLARED_URL_PATTERN);
      if (match) return match[0];
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  return null;
}

const options = parseOptions(process.argv.slice(2));
const provider = options.provider || 'cloudflared';
const targetUrl = options.url || DEFAULT_TARGET_URL;
const timeoutMs = Number(options.timeout_ms ?? 20000);

if (provider !== 'cloudflared') {
  fail(
    'Only provider=cloudflared is currently automated. Install cloudflared or add another provider adapter.',
  );
}

const existing = await readMetadata();
if (existing?.pid && isPidRunning(existing.pid)) {
  console.log('[start-woodpecker-public-tunnel] existing tunnel is running');
  console.log(`pid=${existing.pid}`);
  console.log(`publicUrl=${existing.publicUrl || '<pending>'}`);
  console.log(`log=${existing.logPath}`);
  process.exit(0);
}

const cloudflaredPath = commandPath('cloudflared');
if (!cloudflaredPath) {
  fail(
    'cloudflared is not installed. Install it, then rerun this command. On macOS: brew install cloudflared',
  );
}

await mkdir(path.dirname(METADATA_PATH), { recursive: true });
const logFd = openSync(LOG_PATH, 'w');
const child = spawn(cloudflaredPath, ['tunnel', '--url', targetUrl, '--no-autoupdate'], {
  cwd: process.cwd(),
  detached: true,
  stdio: ['ignore', logFd, logFd],
});
child.unref();
closeSync(logFd);

const publicUrl = await waitForCloudflaredUrl(LOG_PATH, timeoutMs);
const metadata = {
  schemaVersion: 'collab-woodpecker-public-tunnel/v1',
  provider,
  pid: child.pid,
  targetUrl,
  publicUrl,
  logPath: LOG_PATH,
  startedAt: new Date().toISOString(),
};

await writeFile(METADATA_PATH, `${JSON.stringify(metadata, null, 2)}\n`);

if (!publicUrl) {
  fail(`tunnel started but no public URL was detected within ${timeoutMs}ms. Check ${LOG_PATH}.`);
}

console.log('[start-woodpecker-public-tunnel] tunnel ready');
console.log(`pid=${child.pid}`);
console.log(`targetUrl=${targetUrl}`);
console.log(`publicUrl=${publicUrl}`);
console.log(`callbackUrl=${publicUrl}/authorize`);
console.log(`metadata=${METADATA_PATH}`);
