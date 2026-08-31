#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import net from 'node:net';
import { readEnvFile, parseOptions } from '../local-smoke/local-service-common.mjs';

const DEFAULT_WOODPECKER_ENV = 'config/cicd/woodpecker/woodpecker.env';

const REQUIRED_KEYS = [
  'WOODPECKER_HOST',
  'WOODPECKER_GITHUB_CLIENT',
  'WOODPECKER_GITHUB_SECRET',
  'WOODPECKER_AGENT_SECRET',
];
const PUBLIC_TUNNEL_METADATA_PATH = '.tmp/ci-woodpecker/public-tunnel.json';

function fail(messages) {
  for (const message of messages) {
    console.error(`[validate-woodpecker-env] ${message}`);
  }
  process.exit(1);
}

function masked(value) {
  if (!value) return '<empty>';
  return '<set>';
}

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

function hostnameFromUrl(value) {
  try {
    const url = new URL(value);
    return url.hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isTryCloudflareHost(value) {
  return hostnameFromUrl(value).endsWith('.trycloudflare.com');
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

async function readTunnelMetadata() {
  if (!existsSync(PUBLIC_TUNNEL_METADATA_PATH)) return null;
  try {
    return JSON.parse(await readFile(PUBLIC_TUNNEL_METADATA_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function isValidHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function isPrivateIpv4(hostname) {
  const parts = hostname.split('.').map(part => Number(part));
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    (a === 100 && b >= 64 && b <= 127) ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168)) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isPrivateIpv6(hostname) {
  const normalized = hostname.replace(/^\[/, '').replace(/\]$/, '').toLowerCase();
  return (
    normalized === '::1' ||
    normalized === '::' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80:')
  );
}

function isLocalOnlyHost(value) {
  const hostname = hostnameFromUrl(value);
  if (!hostname) return false;
  const normalizedHostname = hostname.replace(/^\[/, '').replace(/\]$/, '');
  if (
    normalizedHostname === 'localhost' ||
    normalizedHostname === '0.0.0.0' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local')
  ) {
    return true;
  }
  const ipVersion = net.isIP(normalizedHostname);
  if (ipVersion === 4) return isPrivateIpv4(normalizedHostname);
  if (ipVersion === 6) return isPrivateIpv6(normalizedHostname);
  return false;
}

async function isReachable(url, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'manual',
      signal: controller.signal,
    });
    if (response.status >= 200 && response.status < 500) return true;
    const getResponse = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
    });
    return getResponse.status >= 200 && getResponse.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

const options = parseOptions(process.argv.slice(2));
const envFile = options.woodpecker_env || options.env_file || DEFAULT_WOODPECKER_ENV;
const failures = [];
const envFileExists = existsSync(envFile);
const fileEnv = envFileExists ? await readEnvFile(envFile) : {};
const env = { ...fileEnv, ...process.env };
const envSource = envFileExists ? `${envFile} + process.env` : 'process.env';
const warnings = [];
const woodpeckerHost = normalizeBaseUrl(env.WOODPECKER_HOST);
const gatewayPublicHost = normalizeBaseUrl(env.WOODPECKER_GATEWAY_PUBLIC_HOST);
const publicWoodpeckerHost = gatewayPublicHost || woodpeckerHost;
const tunnelMetadata = await readTunnelMetadata();
const tunnelPublicUrl = normalizeBaseUrl(tunnelMetadata?.publicUrl);

for (const key of REQUIRED_KEYS) {
  if (!env[key]?.trim()) {
    failures.push(`${key} must be set in ${envSource}.`);
  }
}

if (!envFileExists && failures.length > 0) {
  failures.push(
    `Woodpecker env file is missing: ${envFile}. Provide process env directly from a local secret manager, create the repo-local ignored env file, or pass --env-file <path>.`,
  );
}

if (env.WOODPECKER_AGENT_SECRET && env.WOODPECKER_AGENT_SECRET.length < 32) {
  failures.push('WOODPECKER_AGENT_SECRET should be at least 32 characters.');
}

if (env.WOODPECKER_HOST && !isValidHttpUrl(env.WOODPECKER_HOST)) {
  failures.push('WOODPECKER_HOST must be an http(s) URL.');
}

if (env.WOODPECKER_GATEWAY_PUBLIC_HOST && !isValidHttpUrl(env.WOODPECKER_GATEWAY_PUBLIC_HOST)) {
  failures.push('WOODPECKER_GATEWAY_PUBLIC_HOST must be an http(s) URL when set.');
}

if (gatewayPublicHost && woodpeckerHost && gatewayPublicHost !== woodpeckerHost) {
  warnings.push(
    'WOODPECKER_GATEWAY_PUBLIC_HOST differs from WOODPECKER_HOST. For GitHub OAuth stability, the Woodpecker server WOODPECKER_HOST should usually be the stable gateway URL.',
  );
}

if (woodpeckerHost && isTryCloudflareHost(woodpeckerHost) && !gatewayPublicHost) {
  warnings.push(
    'WOODPECKER_HOST uses a Cloudflare quick tunnel URL. GitHub OAuth callback must be updated whenever this URL changes; use WOODPECKER_GATEWAY_PUBLIC_HOST plus the Vercel Edge Config gateway or use another static domain.',
  );
}

if (env.WOODPECKER_OPEN !== 'true' && !env.WOODPECKER_ADMIN?.trim()) {
  failures.push(
    'WOODPECKER_ADMIN must be set when WOODPECKER_OPEN is not true; otherwise first GitHub OAuth login is rejected because registration is closed.',
  );
}

if (options.require_public_host && isLocalOnlyHost(publicWoodpeckerHost)) {
  failures.push(
    'WOODPECKER_GATEWAY_PUBLIC_HOST or WOODPECKER_HOST must be a public, externally reachable URL for GitHub OAuth callback and webhook delivery.',
  );
}

if (options.require_current_tunnel && gatewayPublicHost) {
  if (!tunnelMetadata) {
    failures.push(
      `WOODPECKER_GATEWAY_PUBLIC_HOST is configured, but ${PUBLIC_TUNNEL_METADATA_PATH} is missing. Run node config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs before updating the Vercel gateway origin.`,
    );
  } else if (!tunnelPublicUrl) {
    failures.push(`${PUBLIC_TUNNEL_METADATA_PATH} does not contain a valid publicUrl.`);
  } else if (!isPidRunning(tunnelMetadata.pid)) {
    failures.push(
      `WOODPECKER_GATEWAY_PUBLIC_HOST is configured, but the recorded tunnel process is not running: pid=${tunnelMetadata.pid}.`,
    );
  } else {
    warnings.push(
      'WOODPECKER_GATEWAY_PUBLIC_HOST is stable; run node config/cicd/scripts/vercel/validate-woodpecker-gateway.mjs --require-current-tunnel to verify Edge Config points to the active quick tunnel origin.',
    );
  }
} else if (options.require_current_tunnel && isTryCloudflareHost(woodpeckerHost)) {
  if (!tunnelMetadata) {
    failures.push(
      `WOODPECKER_HOST uses a quick tunnel, but ${PUBLIC_TUNNEL_METADATA_PATH} is missing. Run node config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs, use the Vercel Edge Config gateway, or use another fixed public hostname.`,
    );
  } else if (!tunnelPublicUrl) {
    failures.push(`${PUBLIC_TUNNEL_METADATA_PATH} does not contain a valid publicUrl.`);
  } else if (tunnelPublicUrl !== woodpeckerHost) {
    failures.push(
      `WOODPECKER_HOST (${woodpeckerHost}) does not match the active tunnel publicUrl (${tunnelPublicUrl}). Update ${DEFAULT_WOODPECKER_ENV} and the GitHub OAuth callback URL.`,
    );
  } else if (!isPidRunning(tunnelMetadata.pid)) {
    failures.push(
      `WOODPECKER_HOST matches tunnel metadata, but the recorded tunnel process is not running: pid=${tunnelMetadata.pid}.`,
    );
  }
}

if (options.check_reachable && isValidHttpUrl(publicWoodpeckerHost)) {
  const reachable = await isReachable(publicWoodpeckerHost, Number(options.timeout_ms ?? 5000));
  if (!reachable) {
    failures.push(`public Woodpecker host is not reachable over HTTP: ${publicWoodpeckerHost}`);
  }
}

if (failures.length > 0) {
  fail(failures);
}

console.log(`[validate-woodpecker-env] ok: ${envSource}`);
console.log(`WOODPECKER_HOST=${env.WOODPECKER_HOST}`);
console.log(`WOODPECKER_GATEWAY_PUBLIC_HOST=${env.WOODPECKER_GATEWAY_PUBLIC_HOST || '<empty>'}`);
console.log(
  `WOODPECKER_EDGE_CONFIG_ORIGIN_KEY=${env.WOODPECKER_EDGE_CONFIG_ORIGIN_KEY || '<default>'}`,
);
for (const warning of warnings) {
  console.log(`[validate-woodpecker-env] warning: ${warning}`);
}
if (options.require_public_host) {
  console.log('WOODPECKER_HOST_PUBLIC=ready');
}
if (options.check_reachable) {
  console.log('WOODPECKER_HOST_REACHABLE=ready');
}
if (options.require_current_tunnel && (gatewayPublicHost || isTryCloudflareHost(woodpeckerHost))) {
  console.log('WOODPECKER_HOST_TUNNEL=ready');
}
console.log(`WOODPECKER_GITHUB_CLIENT=${masked(env.WOODPECKER_GITHUB_CLIENT)}`);
console.log(`WOODPECKER_GITHUB_SECRET=${masked(env.WOODPECKER_GITHUB_SECRET)}`);
console.log(`WOODPECKER_AGENT_SECRET=${masked(env.WOODPECKER_AGENT_SECRET)}`);
console.log(`WOODPECKER_TOKEN=${masked(env.WOODPECKER_TOKEN)}`);
console.log(`GITHUB_TOKEN=${masked(env.GITHUB_TOKEN || env.GH_TOKEN)}`);
console.log(`TURBO_TOKEN=${masked(env.TURBO_TOKEN)}`);
console.log(`TURBO_TEAM=${masked(env.TURBO_TEAM)}`);
console.log(`EDGE_CONFIG=${masked(env.EDGE_CONFIG)}`);
console.log(`VERCEL_API_TOKEN=${masked(env.VERCEL_API_TOKEN)}`);
console.log(`VERCEL_EDGE_CONFIG_ID=${masked(env.VERCEL_EDGE_CONFIG_ID)}`);
console.log(`VERCEL_TEAM_ID=${masked(env.VERCEL_TEAM_ID)}`);
