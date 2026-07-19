#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const DEFAULT_OUTPUT = 'docs/plan/rag/lightrag/.env';
const DEFAULT_ENV_FILES = ['.env', '.env.local'];

const args = parseArgs(process.argv.slice(2));
const cwd = process.cwd();
const outputPath = resolve(cwd, args.output ?? DEFAULT_OUTPUT);
const env = loadEnv([...DEFAULT_ENV_FILES.map(path => resolve(cwd, path)), outputPath]);
const provider = args.provider ?? inferProvider(env);
const config = configFor(provider, env);

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, renderEnv(config), 'utf8');

console.log(`lightrag-write-env: provider=${config.provider}`);
console.log(`env: ${relative(cwd, outputPath)}`);
console.log(`apiKey: ${config.hasApiKey ? 'detected' : 'missing'}`);
if (!config.hasApiKey) {
  console.log('note: API key is missing. Fill the generated .env before starting LightRAG.');
}

function configFor(provider, env) {
  if (provider === 'gemini-ollama') {
    const key = firstNonEmpty(env.GEMINI_API_KEY, env.GOOGLE_API_KEY, env.LLM_BINDING_API_KEY);
    return {
      provider,
      hasApiKey: Boolean(key),
      values: {
        ...baseValues(),
        ...lowConcurrencyValues(env),
        LLM_BINDING: 'gemini',
        LLM_MODEL: env.COLLAB_LIGHTRAG_LLM_MODEL || 'gemini-2.5-flash-lite',
        LLM_BINDING_API_KEY: key || 'REPLACE_WITH_GEMINI_API_KEY',
        EMBEDDING_BINDING: 'ollama',
        EMBEDDING_BINDING_HOST:
          env.COLLAB_LIGHTRAG_OLLAMA_HOST || env.OLLAMA_HOST || 'http://localhost:11434',
        EMBEDDING_MODEL: env.COLLAB_LIGHTRAG_EMBEDDING_MODEL || 'nomic-embed-text',
        EMBEDDING_DIM: env.COLLAB_LIGHTRAG_EMBEDDING_DIM || '768',
        EMBEDDING_FUNC_MAX_ASYNC: env.COLLAB_LIGHTRAG_EMBEDDING_MAX_ASYNC || '2',
        LIGHTRAG_KV_STORAGE: 'JsonKVStorage',
        LIGHTRAG_DOC_STATUS_STORAGE: 'JsonDocStatusStorage',
        LIGHTRAG_GRAPH_STORAGE: 'NetworkXStorage',
        LIGHTRAG_VECTOR_STORAGE: 'NanoVectorDBStorage',
      },
    };
  }

  if (provider === 'gemini') {
    const key = firstNonEmpty(
      env.GEMINI_API_KEY,
      env.GOOGLE_API_KEY,
      env.LLM_BINDING_API_KEY,
      env.EMBEDDING_BINDING_API_KEY,
    );
    return {
      provider,
      hasApiKey: Boolean(key),
      values: {
        ...baseValues(),
        ...lowConcurrencyValues(env),
        LLM_BINDING: 'gemini',
        LLM_MODEL: env.COLLAB_LIGHTRAG_LLM_MODEL || 'gemini-2.5-flash-lite',
        LLM_BINDING_API_KEY: key || 'REPLACE_WITH_GEMINI_API_KEY',
        EMBEDDING_BINDING: 'gemini',
        EMBEDDING_MODEL: env.COLLAB_LIGHTRAG_EMBEDDING_MODEL || 'gemini-embedding-001',
        EMBEDDING_DIM: env.COLLAB_LIGHTRAG_EMBEDDING_DIM || '3072',
        EMBEDDING_BINDING_API_KEY: key || 'REPLACE_WITH_GEMINI_API_KEY',
        LIGHTRAG_KV_STORAGE: 'JsonKVStorage',
        LIGHTRAG_DOC_STATUS_STORAGE: 'JsonDocStatusStorage',
        LIGHTRAG_GRAPH_STORAGE: 'NetworkXStorage',
        LIGHTRAG_VECTOR_STORAGE: 'NanoVectorDBStorage',
      },
    };
  }

  const key = firstNonEmpty(env.OPENAI_API_KEY, env.COLLAB_OPENAI_API_KEY);
  return {
    provider: 'openai',
    hasApiKey: Boolean(key),
    values: {
      ...baseValues(),
      MAX_ASYNC_LLM: env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '4',
      EXTRACT_MAX_ASYNC_LLM:
        env.COLLAB_LIGHTRAG_EXTRACT_MAX_ASYNC_LLM || env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '4',
      KEYWORD_MAX_ASYNC_LLM:
        env.COLLAB_LIGHTRAG_KEYWORD_MAX_ASYNC_LLM || env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '4',
      QUERY_MAX_ASYNC_LLM:
        env.COLLAB_LIGHTRAG_QUERY_MAX_ASYNC_LLM || env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '4',
      EMBEDDING_FUNC_MAX_ASYNC: env.COLLAB_LIGHTRAG_EMBEDDING_MAX_ASYNC || '8',
      MAX_PARALLEL_INSERT: env.COLLAB_LIGHTRAG_MAX_PARALLEL_INSERT || '3',
      MAX_PARALLEL_PARSE_NATIVE: env.COLLAB_LIGHTRAG_MAX_PARALLEL_PARSE_NATIVE || '5',
      MAX_PARALLEL_ANALYZE: env.COLLAB_LIGHTRAG_MAX_PARALLEL_ANALYZE || '5',
      LLM_BINDING: 'openai',
      LLM_BINDING_HOST:
        env.OPENAI_BASE_URL || env.COLLAB_OPENAI_BASE_URL || 'https://api.openai.com/v1',
      LLM_MODEL: env.COLLAB_LIGHTRAG_LLM_MODEL || env.COLLAB_DEFAULT_CODEX_MODEL || 'gpt-4o-mini',
      LLM_BINDING_API_KEY: key || 'REPLACE_WITH_OPENAI_API_KEY',
      EMBEDDING_BINDING: 'openai',
      EMBEDDING_BINDING_HOST:
        env.OPENAI_BASE_URL || env.COLLAB_OPENAI_BASE_URL || 'https://api.openai.com/v1',
      EMBEDDING_MODEL: env.COLLAB_LIGHTRAG_EMBEDDING_MODEL || 'text-embedding-3-small',
      EMBEDDING_DIM: env.COLLAB_LIGHTRAG_EMBEDDING_DIM || '1536',
      EMBEDDING_BINDING_API_KEY: key || 'REPLACE_WITH_OPENAI_API_KEY',
      LIGHTRAG_KV_STORAGE: 'JsonKVStorage',
      LIGHTRAG_DOC_STATUS_STORAGE: 'JsonDocStatusStorage',
      LIGHTRAG_GRAPH_STORAGE: 'NetworkXStorage',
      LIGHTRAG_VECTOR_STORAGE: 'NanoVectorDBStorage',
    },
  };
}

function inferProvider(env) {
  if (truthy(env.COLLAB_LIGHTRAG_USE_OLLAMA_EMBEDDING)) return 'gemini-ollama';
  if (firstNonEmpty(env.GEMINI_API_KEY, env.GOOGLE_API_KEY)) return 'gemini';
  return 'openai';
}

function baseValues() {
  return {
    PORT: '9621',
    HOST: '127.0.0.1',
    WEBUI_TITLE: 'Collab Routing Knowledge Base',
    WEBUI_DESCRIPTION: 'Routing, tool policy, and plan compliance knowledge base for Collab.',
    SUMMARY_LANGUAGE: 'Korean',
    LIGHTRAG_PARSER: '*:native-teP,*:legacy-R',
    VLM_PROCESS_ENABLE: 'false',
  };
}

function lowConcurrencyValues(env) {
  return {
    MAX_ASYNC_LLM: env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '1',
    EXTRACT_MAX_ASYNC_LLM:
      env.COLLAB_LIGHTRAG_EXTRACT_MAX_ASYNC_LLM || env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '1',
    KEYWORD_MAX_ASYNC_LLM:
      env.COLLAB_LIGHTRAG_KEYWORD_MAX_ASYNC_LLM || env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '1',
    QUERY_MAX_ASYNC_LLM:
      env.COLLAB_LIGHTRAG_QUERY_MAX_ASYNC_LLM || env.COLLAB_LIGHTRAG_MAX_ASYNC_LLM || '1',
    EMBEDDING_FUNC_MAX_ASYNC: env.COLLAB_LIGHTRAG_EMBEDDING_MAX_ASYNC || '1',
    MAX_PARALLEL_INSERT: env.COLLAB_LIGHTRAG_MAX_PARALLEL_INSERT || '1',
    MAX_PARALLEL_PARSE_NATIVE: env.COLLAB_LIGHTRAG_MAX_PARALLEL_PARSE_NATIVE || '1',
    MAX_PARALLEL_ANALYZE: env.COLLAB_LIGHTRAG_MAX_PARALLEL_ANALYZE || '1',
  };
}

function truthy(value) {
  return ['1', 'true', 'yes', 'on'].includes(
    String(value ?? '')
      .trim()
      .toLowerCase(),
  );
}

function renderEnv(config) {
  return [
    '# Generated by e2e/scripts/routing/lightrag-write-env.mjs',
    '# Keep this file local. Do not commit API keys.',
    `# provider=${config.provider}`,
    '',
    ...Object.entries(config.values).map(([key, value]) => `${key}=${quoteEnv(value)}`),
    '',
  ].join('\n');
}

function loadEnv(paths) {
  const values = { ...process.env };
  for (const path of paths) {
    if (!existsSync(path)) continue;
    const text = readFileSync(path, 'utf8');
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const [key, ...rest] = trimmed.split('=');
      const value = rest
        .join('=')
        .trim()
        .replace(/^['"]|['"]$/g, '');
      if (!(key in values)) values[key] = value;
    }
  }
  return values;
}

function firstNonEmpty(...values) {
  return values.find(value => typeof value === 'string' && value.trim().length > 0);
}

function quoteEnv(value) {
  const text = String(value ?? '');
  if (/^[a-zA-Z0-9_./:@-]+$/.test(text)) return text;
  return JSON.stringify(text);
}

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--output') {
      parsed.output = argv[++index];
    } else if (arg === '--provider') {
      const provider = argv[++index];
      if (!['gemini', 'gemini-ollama', 'openai'].includes(provider)) {
        throw new Error('--provider must be gemini, gemini-ollama, or openai');
      }
      parsed.provider = provider;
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
      'Usage: node e2e/scripts/routing/lightrag-write-env.mjs [options]',
      '',
      'Options:',
      `  --output <path>       Output .env path. Default: ${DEFAULT_OUTPUT}`,
      '  --provider <name>     gemini | gemini-ollama | openai. Default: infer from env keys.',
    ].join('\n'),
  );
}
