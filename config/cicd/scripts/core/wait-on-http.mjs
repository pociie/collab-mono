#!/usr/bin/env node
import http from 'node:http';
import https from 'node:https';
import { parseOptions, sleep } from '../local-smoke/local-service-common.mjs';

function requestStatus(url, timeoutMs) {
  return new Promise(resolve => {
    const client = url.startsWith('https:') ? https : http;
    const request = client.request(url, { method: 'GET', timeout: timeoutMs }, response => {
      response.resume();
      response.once('end', () => resolve({ ok: true, status: response.statusCode ?? 0 }));
    });

    request.once('timeout', () => {
      request.destroy(new Error(`timeout after ${timeoutMs}ms`));
    });
    request.once('error', error => {
      resolve({ ok: false, error: error.message });
    });
    request.end();
  });
}

const options = parseOptions(process.argv.slice(2));
const name = options.name || 'service';
const url = options.url;
const timeoutMs = Number(options.timeout_ms ?? 60000);
const intervalMs = Number(options.interval_ms ?? 1000);
const expectStatus = Number(options.expect_status ?? 200);
const requestTimeoutMs = Math.min(intervalMs, 5000);

if (!url) {
  console.error('[wait-on-http] --url is required');
  process.exit(1);
}

const startedAt = Date.now();
let lastResult = null;

while (Date.now() - startedAt <= timeoutMs) {
  lastResult = await requestStatus(url, requestTimeoutMs);
  if (lastResult.ok && lastResult.status === expectStatus) {
    console.log(`[wait-on-http] ${name} ready: ${url} -> ${lastResult.status}`);
    process.exit(0);
  }
  await sleep(intervalMs);
}

const detail = lastResult?.ok
  ? `last status ${lastResult.status}`
  : `last error ${lastResult?.error ?? 'unknown'}`;
console.error(`[wait-on-http] ${name} not ready after ${timeoutMs}ms: ${url} (${detail})`);
process.exit(1);
