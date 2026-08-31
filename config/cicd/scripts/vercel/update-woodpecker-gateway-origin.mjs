#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions, readEnvFile } from '../local-smoke/local-service-common.mjs';
import { runVercel } from './vercel-cli-common.mjs';

const DEFAULT_WOODPECKER_ENV = 'config/cicd/woodpecker/woodpecker.env';
const DEFAULT_METADATA_PATH = '.tmp/ci-woodpecker/public-tunnel.json';
const DEFAULT_REPORT_PATH = '.tmp/ci-woodpecker/gateway-origin-update.json';
const DEFAULT_ORIGIN_KEY = 'woodpeckerOrigin';

function fail(messages) {
  for (const message of messages) {
    console.error(`[update-woodpecker-gateway-origin] ${message}`);
  }
  process.exit(1);
}

function normalizeHttpsOrigin(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return '';
    url.username = '';
    url.password = '';
    url.hash = '';
    url.search = '';
    url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

function masked(value) {
  return value ? '<set>' : '<empty>';
}

async function readJsonIfExists(filePath) {
  if (!existsSync(filePath)) return null;
  return JSON.parse(await readFile(filePath, 'utf8'));
}

function apiUrl(edgeConfigId, teamId) {
  const url = new URL(`https://api.vercel.com/v1/edge-config/${edgeConfigId}/items`);
  if (teamId) url.searchParams.set('teamId', teamId);
  return url;
}

async function patchEdgeConfig({ token, edgeConfigId, teamId, key, origin }) {
  const response = await fetch(apiUrl(edgeConfigId, teamId), {
    method: 'PATCH',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      items: [
        {
          operation: 'upsert',
          key,
          value: origin,
        },
      ],
    }),
  });
  const body = await response.json().catch(() => null);
  return {
    ok: response.ok,
    status: response.status,
    body,
  };
}

async function readEdgeConfigItems({ token, edgeConfigId, teamId }) {
  const response = await fetch(apiUrl(edgeConfigId, teamId), {
    headers: {
      authorization: `Bearer ${token}`,
    },
  });
  const body = await response.json().catch(() => null);
  return {
    ok: response.ok,
    status: response.status,
    body,
  };
}

function parseCliJson(output) {
  const text = String(output ?? '').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    // Continue with best-effort extraction below. Some CLI invocations may emit
    // a banner before the JSON payload when they are installed on demand.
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

async function patchEdgeConfigWithCli({ edgeConfig, key, origin }) {
  const patch = JSON.stringify({
    items: [
      {
        operation: 'upsert',
        key,
        value: origin,
      },
    ],
  });
  const result = runVercel([
    'edge-config',
    'update',
    edgeConfig,
    '--patch',
    patch,
    '--format',
    'json',
  ]);
  return {
    ok: result.status === 0,
    status: result.status,
    body: parseCliJson(result.stdout),
    stderr: result.stderr?.trim() || null,
    command: result.command,
  };
}

async function readEdgeConfigItemWithCli({ edgeConfig, key }) {
  const result = runVercel(['edge-config', 'items', edgeConfig, '--key', key, '--format', 'json']);
  return {
    ok: result.status === 0,
    status: result.status,
    body: parseCliJson(result.stdout),
    stderr: result.stderr?.trim() || null,
    command: result.command,
  };
}

const options = parseOptions(process.argv.slice(2));
const envFile = options.env_file || options.woodpecker_env || DEFAULT_WOODPECKER_ENV;
const fileEnv = existsSync(envFile) ? await readEnvFile(envFile) : {};
const env = { ...fileEnv, ...process.env };
const metadataPath = options.metadata_path || DEFAULT_METADATA_PATH;
const metadata = await readJsonIfExists(metadataPath);
const origin = normalizeHttpsOrigin(
  options.origin || env.WOODPECKER_GATEWAY_ORIGIN || metadata?.publicUrl,
);
const token = env.VERCEL_API_TOKEN;
const edgeConfigId = options.edge_config_id || env.VERCEL_EDGE_CONFIG_ID;
const edgeConfig = cliEdgeConfigIdentifier(options, env);
const teamId = options.team_id || env.VERCEL_TEAM_ID;
const key = options.key || env.WOODPECKER_EDGE_CONFIG_ORIGIN_KEY || DEFAULT_ORIGIN_KEY;
const reportPath = options.report_path || DEFAULT_REPORT_PATH;
const dryRun = Boolean(options.dry_run);
const failures = [];
const canUseRestApi = Boolean(token && edgeConfigId);

if (!origin) {
  failures.push(
    `A valid https origin is required. Run node config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs first, pass --origin, or set WOODPECKER_GATEWAY_ORIGIN. metadata=${metadataPath}`,
  );
}
if (!edgeConfig)
  failures.push('VERCEL_EDGE_CONFIG_ID, VERCEL_EDGE_CONFIG_SLUG, or --edge-config is required.');
if (!canUseRestApi && !dryRun && !edgeConfig) {
  failures.push(
    'Either VERCEL_API_TOKEN with VERCEL_EDGE_CONFIG_ID or a Vercel CLI Edge Config id/slug is required.',
  );
}
if (!/^[A-Za-z][A-Za-z0-9_-]{0,255}$/.test(key)) {
  failures.push(
    `Edge Config key must start with a letter and use alphanumeric, "_" or "-": ${key}`,
  );
}

if (failures.length > 0) fail(failures);

let patchResult = null;
let verifyResult = null;
if (!dryRun) {
  patchResult = canUseRestApi
    ? await patchEdgeConfig({
        token,
        edgeConfigId,
        teamId,
        key,
        origin,
      })
    : await patchEdgeConfigWithCli({
        edgeConfig,
        key,
        origin,
      });
  if (!patchResult.ok) {
    fail([
      `Vercel Edge Config update failed: ${canUseRestApi ? 'HTTP' : 'CLI'} ${patchResult.status}`,
      JSON.stringify(patchResult.body ?? {}, null, 2),
      patchResult.stderr ? `stderr=${patchResult.stderr}` : '',
    ]);
  }

  verifyResult = canUseRestApi
    ? await readEdgeConfigItems({
        token,
        edgeConfigId,
        teamId,
      })
    : await readEdgeConfigItemWithCli({
        edgeConfig,
        key,
      });
  if (!verifyResult.ok) {
    fail([
      `Vercel Edge Config verification read failed: ${canUseRestApi ? 'HTTP' : 'CLI'} ${verifyResult.status}`,
      JSON.stringify(verifyResult.body ?? {}, null, 2),
      verifyResult.stderr ? `stderr=${verifyResult.stderr}` : '',
    ]);
  }
}

const currentValue = canUseRestApi ? verifyResult?.body?.[key] : verifyResult?.body?.value;
const report = {
  schemaVersion: 'collab-woodpecker-gateway-origin-update/v1',
  ok: dryRun || currentValue === origin,
  dryRun,
  method: canUseRestApi ? 'vercel-rest-api' : 'vercel-cli',
  edgeConfig,
  edgeConfigId: edgeConfigId || null,
  teamId: teamId || null,
  key,
  origin,
  metadataPath,
  token: masked(token),
  patchStatus: patchResult?.status ?? null,
  verifiedValueMatches: dryRun ? null : currentValue === origin,
  updatedAt: new Date().toISOString(),
};

await mkdir(path.dirname(reportPath), { recursive: true });
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);

if (!report.ok) {
  fail([
    `Vercel Edge Config verification did not return the expected value for ${key}.`,
    `report=${reportPath}`,
  ]);
}

console.log('[update-woodpecker-gateway-origin] ok');
console.log(`key=${key}`);
console.log(`origin=${origin}`);
console.log(`report=${reportPath}`);
