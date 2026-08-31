#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions, readEnvFile } from '../local-smoke/local-service-common.mjs';
import { runVercel } from './vercel-cli-common.mjs';

const DEFAULT_WOODPECKER_ENV = 'config/cicd/woodpecker/woodpecker.env';
const DEFAULT_METADATA_PATH = '.tmp/ci-woodpecker/public-tunnel.json';
const DEFAULT_REPORT_PATH = '.tmp/ci-woodpecker/gateway-validation.json';
const DEFAULT_ORIGIN_KEY = 'woodpeckerOrigin';

function normalizeBaseUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    url.hash = '';
    url.search = '';
    url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

async function readJsonIfExists(filePath) {
  if (!existsSync(filePath)) return null;
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(options.timeoutMs ?? 5000));
  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: options.headers,
      signal: controller.signal,
    });
    const body = await response.json().catch(() => null);
    return {
      ok: response.ok,
      status: response.status,
      body,
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      body: null,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timeout);
  }
}

function apiUrl(edgeConfigId, teamId) {
  const url = new URL(`https://api.vercel.com/v1/edge-config/${edgeConfigId}/items`);
  if (teamId) url.searchParams.set('teamId', teamId);
  return url;
}

function parseCliJson(output) {
  const text = String(output ?? '').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    // Continue with best-effort extraction below. On-demand CLI installs can
    // prepend informational output before the JSON payload.
  }
  const firstJsonIndex = Math.min(
    ...['[', '{', '"'].map(marker => text.indexOf(marker)).filter(index => index >= 0),
  );
  if (!Number.isFinite(firstJsonIndex)) return null;
  return JSON.parse(text.slice(firstJsonIndex));
}

function cliEdgeConfigIdentifier(options, env) {
  return (
    options.edge_config ||
    options.edge_config_id ||
    env.VERCEL_EDGE_CONFIG_ID ||
    env.VERCEL_EDGE_CONFIG_SLUG ||
    'woodpecker-gateway'
  );
}

async function readEdgeConfigItemWithCli({ edgeConfig, key }) {
  const result = runVercel(['edge-config', 'items', edgeConfig, '--key', key, '--format', 'json']);
  return {
    ok: result.status === 0,
    status: result.status,
    body: parseCliJson(result.stdout),
    error: result.stderr?.trim() || null,
    command: result.command,
  };
}

const options = parseOptions(process.argv.slice(2));
const envFile = options.env_file || options.woodpecker_env || DEFAULT_WOODPECKER_ENV;
const fileEnv = existsSync(envFile) ? await readEnvFile(envFile) : {};
const env = { ...fileEnv, ...process.env };
const gatewayUrl = normalizeBaseUrl(
  options.gateway_url || env.WOODPECKER_GATEWAY_PUBLIC_HOST || env.WOODPECKER_HOST,
);
const metadataPath = options.metadata_path || DEFAULT_METADATA_PATH;
const metadata = await readJsonIfExists(metadataPath);
const expectedOrigin = normalizeBaseUrl(options.expected_origin || metadata?.publicUrl);
const edgeConfigId = options.edge_config_id || env.VERCEL_EDGE_CONFIG_ID;
const edgeConfig = cliEdgeConfigIdentifier(options, env);
const teamId = options.team_id || env.VERCEL_TEAM_ID;
const token = env.VERCEL_API_TOKEN;
const key = options.key || env.WOODPECKER_EDGE_CONFIG_ORIGIN_KEY || DEFAULT_ORIGIN_KEY;
const timeoutMs = Number(options.timeout_ms ?? 8000);
const requireCurrentTunnel = Boolean(options.require_current_tunnel);
const reportPath = options.report_path || DEFAULT_REPORT_PATH;
const failures = [];
const findings = [];

if (!gatewayUrl) {
  failures.push('WOODPECKER_GATEWAY_PUBLIC_HOST, WOODPECKER_HOST, or --gateway-url is required.');
}

let health = null;
if (gatewayUrl) {
  health = await fetchJson(`${gatewayUrl}/_gateway/health?checkOrigin=1`, { timeoutMs });
  findings.push({
    id: 'gateway:health',
    ok: health.ok && health.body?.ok === true,
    status: health.status,
    body: health.body,
    error: health.error,
  });
  if (!health.ok || health.body?.ok !== true) {
    failures.push(`gateway health check failed for ${gatewayUrl}/_gateway/health?checkOrigin=1`);
  }
}

let edgeConfigRead = null;
let edgeConfigOrigin = '';
if (token && edgeConfigId) {
  edgeConfigRead = await fetchJson(apiUrl(edgeConfigId, teamId), {
    headers: {
      authorization: `Bearer ${token}`,
    },
    timeoutMs,
  });
  edgeConfigOrigin = normalizeBaseUrl(edgeConfigRead.body?.[key]);
  findings.push({
    id: 'edge-config:origin',
    ok: edgeConfigRead.ok && Boolean(edgeConfigOrigin),
    status: edgeConfigRead.status,
    key,
    valuePresent: Boolean(edgeConfigOrigin),
    error: edgeConfigRead.error,
  });
  if (!edgeConfigRead.ok || !edgeConfigOrigin) {
    failures.push(`could not read ${key} from Vercel Edge Config for verification.`);
  }
} else if (edgeConfig) {
  edgeConfigRead = await readEdgeConfigItemWithCli({ edgeConfig, key });
  edgeConfigOrigin = normalizeBaseUrl(edgeConfigRead.body?.value);
  findings.push({
    id: 'edge-config:origin',
    ok: edgeConfigRead.ok && Boolean(edgeConfigOrigin),
    status: edgeConfigRead.status,
    key,
    valuePresent: Boolean(edgeConfigOrigin),
    error: edgeConfigRead.error,
    method: 'vercel-cli',
  });
  if (requireCurrentTunnel && (!edgeConfigRead.ok || !edgeConfigOrigin)) {
    failures.push(`could not read ${key} from Vercel Edge Config through Vercel CLI.`);
  }
} else if (requireCurrentTunnel) {
  failures.push('Vercel Edge Config id/slug is required when --require-current-tunnel is used.');
}

if (requireCurrentTunnel) {
  if (!expectedOrigin) {
    failures.push(
      `current tunnel metadata is missing or invalid: ${metadataPath}. Run node config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs first.`,
    );
  } else if (edgeConfigOrigin && edgeConfigOrigin !== expectedOrigin) {
    failures.push(
      `Edge Config ${key} (${edgeConfigOrigin}) does not match current tunnel origin (${expectedOrigin}).`,
    );
  }
}

const report = {
  schemaVersion: 'collab-woodpecker-gateway-validation/v1',
  ok: failures.length === 0,
  gatewayUrl,
  key,
  edgeConfig,
  edgeConfigId: edgeConfigId || null,
  teamId: teamId || null,
  expectedOrigin: expectedOrigin || null,
  edgeConfigOrigin: edgeConfigOrigin || null,
  metadataPath,
  findings,
  failures,
  checkedAt: new Date().toISOString(),
};

await mkdir(path.dirname(reportPath), { recursive: true });
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);

if (failures.length > 0) {
  console.error('[validate-woodpecker-gateway] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  console.error(`report=${reportPath}`);
  process.exit(1);
}

console.log('[validate-woodpecker-gateway] ok');
console.log(`gatewayUrl=${gatewayUrl}`);
console.log(`report=${reportPath}`);
