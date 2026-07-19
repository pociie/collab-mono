#!/usr/bin/env node

const DEFAULT_BASE_URL = 'http://127.0.0.1:9621';
const DEFAULT_MODE = 'mix';

const args = parseArgs(process.argv.slice(2));
if (!args.query) throw new Error('--query is required');

const baseUrl = trimSlash(args.baseUrl ?? process.env.COLLAB_LIGHTRAG_BASE_URL ?? DEFAULT_BASE_URL);
const apiKey = args.apiKey ?? process.env.COLLAB_LIGHTRAG_API_KEY;
const mode = args.mode ?? process.env.COLLAB_LIGHTRAG_QUERY_MODE ?? DEFAULT_MODE;
const result = await queryLightRag({ baseUrl, apiKey, query: args.query, mode });

console.log(JSON.stringify(result, null, 2));

async function queryLightRag(input) {
  const direct = await tryPostJson(
    `${input.baseUrl}/query`,
    {
      query: input.query,
      mode: input.mode,
      only_need_context: Boolean(args.contextOnly),
      response_type: 'Multiple Paragraphs',
    },
    input.apiKey,
  );
  if (direct.ok) {
    return {
      ok: true,
      provider: 'lightrag',
      endpoint: '/query',
      mode: input.mode,
      query: input.query,
      response: direct.value,
    };
  }

  const generate = await tryPostJson(
    `${input.baseUrl}/api/generate`,
    {
      model: process.env.COLLAB_LIGHTRAG_OLLAMA_MODEL ?? 'lightrag:latest',
      prompt: `/${input.mode}${args.contextOnly ? 'context' : ''} ${input.query}`,
      stream: false,
    },
    input.apiKey,
  );
  if (generate.ok) {
    return {
      ok: true,
      provider: 'lightrag',
      endpoint: '/api/generate',
      mode: input.mode,
      query: input.query,
      response: generate.value,
      fallbackFrom: {
        endpoint: '/query',
        error: direct.error,
      },
    };
  }

  return {
    ok: false,
    provider: 'lightrag',
    mode: input.mode,
    query: input.query,
    errors: [
      { endpoint: '/query', error: direct.error },
      { endpoint: '/api/generate', error: generate.error },
    ],
  };
}

async function tryPostJson(url, body, apiKey) {
  try {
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
    if (!response.ok) return { ok: false, error: `${response.status} ${text}` };
    return { ok: true, value: parseMaybeJson(text) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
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
    if (arg === '--query') {
      parsed.query = argv[++index];
    } else if (arg === '--mode') {
      parsed.mode = argv[++index];
    } else if (arg === '--base-url') {
      parsed.baseUrl = argv[++index];
    } else if (arg === '--api-key') {
      parsed.apiKey = argv[++index];
    } else if (arg === '--context-only') {
      parsed.contextOnly = true;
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
      'Usage: node e2e/scripts/routing/lightrag-query-routing-corpus.mjs --query <text> [options]',
      '',
      'Options:',
      `  --base-url <url>   LightRAG base URL. Default: ${DEFAULT_BASE_URL}`,
      `  --mode <mode>      local | global | hybrid | naive | mix. Default: ${DEFAULT_MODE}`,
      '  --api-key <key>    Optional LightRAG API key.',
      '  --context-only     Ask LightRAG for retrieved context only when supported.',
    ].join('\n'),
  );
}

function trimSlash(value) {
  return String(value).replace(/\/+$/, '');
}
