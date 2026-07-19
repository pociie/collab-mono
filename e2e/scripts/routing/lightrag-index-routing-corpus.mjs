#!/usr/bin/env node

const DEFAULT_BASE_URL = 'http://127.0.0.1:9621';

const args = parseArgs(process.argv.slice(2));
const baseUrl = trimSlash(args.baseUrl ?? process.env.COLLAB_LIGHTRAG_BASE_URL ?? DEFAULT_BASE_URL);
const apiKey = args.apiKey ?? process.env.COLLAB_LIGHTRAG_API_KEY;

await assertHealthy(baseUrl, apiKey);
const result = await postJson(`${baseUrl}/documents/scan`, {}, apiKey);

console.log(
  JSON.stringify(
    {
      ok: true,
      endpoint: `${baseUrl}/documents/scan`,
      result,
    },
    null,
    2,
  ),
);

async function assertHealthy(baseUrl, apiKey) {
  const response = await fetch(`${baseUrl}/health`, {
    headers: authHeaders(apiKey),
  });
  if (!response.ok) {
    throw new Error(`LightRAG health check failed: ${response.status} ${await response.text()}`);
  }
}

async function postJson(url, body, apiKey) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...authHeaders(apiKey),
      accept: 'application/json',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${url} failed: ${response.status} ${text}`);
  return parseMaybeJson(text);
}

function authHeaders(apiKey) {
  return apiKey ? { 'X-API-Key': apiKey } : {};
}

function parseMaybeJson(text) {
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--base-url') {
      parsed.baseUrl = argv[++index];
    } else if (arg === '--api-key') {
      parsed.apiKey = argv[++index];
    } else if (arg === '--help') {
      printHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return parsed;
}

function printHelp() {
  console.log(
    [
      'Usage: node e2e/scripts/routing/lightrag-index-routing-corpus.mjs [options]',
      '',
      'Options:',
      `  --base-url <url>   LightRAG base URL. Default: ${DEFAULT_BASE_URL}`,
      '  --api-key <key>    Optional LightRAG API key.',
    ].join('\n'),
  );
}

function trimSlash(value) {
  return String(value).replace(/\/+$/, '');
}
