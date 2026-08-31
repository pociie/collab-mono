#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { Resolver } from 'node:dns/promises';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions, readEnvFile } from '../local-smoke/local-service-common.mjs';
import { projectRoot, runVercel } from './vercel-cli-common.mjs';

const DEFAULT_WOODPECKER_ENV = 'config/cicd/woodpecker/woodpecker.env';
const START_TUNNEL_SCRIPT = 'config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs';
const STOP_TUNNEL_SCRIPT = 'config/cicd/scripts/woodpecker/stop-woodpecker-public-tunnel.mjs';
const UPDATE_ORIGIN_SCRIPT = 'config/cicd/scripts/vercel/update-woodpecker-gateway-origin.mjs';
const VALIDATE_GATEWAY_SCRIPT = 'config/cicd/scripts/vercel/validate-woodpecker-gateway.mjs';
const DEFAULT_METADATA_PATH = '.tmp/ci-woodpecker/public-tunnel.json';
const DEFAULT_REPORT_PATH = '.tmp/ci-woodpecker/gateway-origin-ensure.json';
const DEFAULT_ORIGIN_KEY = 'woodpeckerOrigin';
const DEFAULT_TARGET_URL = 'http://127.0.0.1:8000';
const DEFAULT_GATEWAY_HOST = 'https://project-7qa0p.vercel.app';

process.chdir(projectRoot);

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
    return new URL(value).hostname;
  } catch {
    return '';
  }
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

async function resolvePublicDns(url) {
  const hostname = hostnameFromUrl(url);
  if (!hostname) return { ok: false, error: 'invalid url hostname' };

  const resolver = new Resolver();
  resolver.setServers(['1.1.1.1', '8.8.8.8']);

  try {
    const records = await resolver.resolve4(hostname);
    return { ok: records.length > 0, records };
  } catch (ipv4Error) {
    try {
      const records = await resolver.resolve6(hostname);
      return { ok: records.length > 0, records };
    } catch (ipv6Error) {
      return {
        ok: false,
        error: ipv6Error instanceof Error ? ipv6Error.message : String(ipv6Error),
        previousError: ipv4Error instanceof Error ? ipv4Error.message : String(ipv4Error),
      };
    }
  }
}

function sleep(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

async function waitForPublishedOrigin(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let status = { ok: false, status: null, error: 'not checked' };
  let dns = { ok: false, error: 'not checked' };

  while (Date.now() <= deadline) {
    status = await fetchStatus(url, Math.min(5000, timeoutMs));
    dns = await resolvePublicDns(url);
    if (status.ok || dns.ok) break;
    await sleep(1000);
  }

  return {
    ok: status.ok || dns.ok,
    status,
    dns,
  };
}

async function readJsonIfExists(filePath) {
  const absolutePath = path.resolve(projectRoot, filePath);
  if (!existsSync(absolutePath)) return null;
  try {
    return JSON.parse(await readFile(absolutePath, 'utf8'));
  } catch {
    return null;
  }
}

async function fetchStatus(url, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'manual',
      signal: controller.signal,
    });
    if (response.status >= 200 && response.status < 500) {
      return { ok: true, status: response.status };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return fetchStatusWithGet(url, timeoutMs, message);
  } finally {
    clearTimeout(timeout);
  }

  return fetchStatusWithGet(url, timeoutMs, '');
}

async function fetchStatusWithGet(url, timeoutMs, previousError) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
    });
    return {
      ok: response.status >= 200 && response.status < 500,
      status: response.status,
      error: previousError || null,
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      error: error instanceof Error ? error.message : String(error),
      previousError: previousError || null,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchJson(url, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      redirect: 'manual',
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

function parseCliJson(output) {
  const text = String(output ?? '').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    // On-demand CLI installs can prepend informational output before JSON.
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

async function readEdgeConfigItem({ edgeConfig, key }) {
  const result = runVercel(['edge-config', 'items', edgeConfig, '--key', key, '--format', 'json']);
  const body = parseCliJson(result.stdout);
  return {
    ok: result.status === 0 && Boolean(body),
    status: result.status,
    body,
    value: normalizeBaseUrl(body?.value),
    error: result.stderr?.trim() || null,
    command: result.command,
  };
}

function runNodeScript(scriptPath, args, env) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: projectRoot,
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60000,
  });
  return {
    ok: result.status === 0,
    status: result.status,
    stdout: result.stdout?.trim() || '',
    stderr: result.stderr?.trim() || '',
    command: ['node', scriptPath, ...args].join(' '),
  };
}

function addFinding(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence: evidence.filter(Boolean) });
}

function hasBlocker(findings) {
  return findings.some(finding => finding.status === 'blocker');
}

async function writeReport(reportPath, report) {
  const absolutePath = path.resolve(projectRoot, reportPath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, `${JSON.stringify(report, null, 2)}\n`);
}

function scriptArgs(baseArgs, optionalArgs) {
  const args = [...baseArgs];
  for (const [key, value] of optionalArgs) {
    if (!value) continue;
    args.push(key, String(value));
  }
  return args;
}

const options = parseOptions(process.argv.slice(2));
const envFile = options.env_file || options.woodpecker_env || DEFAULT_WOODPECKER_ENV;
const envFileValues = existsSync(path.resolve(projectRoot, envFile))
  ? await readEnvFile(envFile)
  : {};
const env = { ...envFileValues, ...process.env };
const timeoutMs = Number(options.timeout_ms ?? 8000);
const targetUrl = normalizeBaseUrl(
  options.target_url || env.WOODPECKER_GATEWAY_TARGET_URL || DEFAULT_TARGET_URL,
);
const gatewayUrl = normalizeBaseUrl(
  options.gateway_url ||
    env.WOODPECKER_GATEWAY_PUBLIC_HOST ||
    env.WOODPECKER_HOST ||
    DEFAULT_GATEWAY_HOST,
);
const metadataPath = options.metadata_path || DEFAULT_METADATA_PATH;
const reportPath = options.report_path || DEFAULT_REPORT_PATH;
const key = options.key || env.WOODPECKER_EDGE_CONFIG_ORIGIN_KEY || DEFAULT_ORIGIN_KEY;
const edgeConfig = cliEdgeConfigIdentifier(options, env);
const checkOnly = Boolean(options.check_only);
const forceRefresh = Boolean(options.force_refresh);
const findings = [];
const actions = [];

const targetStatus = targetUrl
  ? await fetchStatus(targetUrl, timeoutMs)
  : { ok: false, status: null, error: 'missing target url' };
addFinding(
  findings,
  targetStatus.ok ? 'pass' : 'blocker',
  'woodpecker:local-target',
  targetStatus.ok
    ? `Local Woodpecker target is reachable: ${targetUrl}`
    : `Local Woodpecker target is not reachable: ${targetUrl || '<missing>'}`,
  [targetStatus.error, targetStatus.previousError],
);

const metadata = await readJsonIfExists(metadataPath);
const metadataOrigin = normalizeBaseUrl(metadata?.publicUrl);
const metadataPidRunning = isPidRunning(metadata?.pid);
const metadataOriginStatus = metadataOrigin
  ? await fetchStatus(metadataOrigin, timeoutMs)
  : { ok: false, status: null, error: 'missing metadata publicUrl' };
const metadataOriginDns = metadataOrigin
  ? await resolvePublicDns(metadataOrigin)
  : { ok: false, error: 'missing metadata publicUrl' };
const metadataPublished = metadataOriginStatus.ok || metadataOriginDns.ok;
const metadataReady = Boolean(metadataOrigin && metadataPidRunning && metadataPublished);
addFinding(
  findings,
  metadataReady ? 'pass' : 'warn',
  'tunnel:metadata',
  metadataReady
    ? `Recorded quick tunnel is running and published: ${metadataOrigin}`
    : 'Recorded quick tunnel is missing, stopped, or unreachable.',
  [
    metadataOrigin ? `publicUrl=${metadataOrigin}` : `metadata=${metadataPath}`,
    metadata?.pid ? `pid=${metadata.pid}` : '',
    metadata?.pid ? `pidRunning=${metadataPidRunning}` : '',
    metadataOriginStatus.ok ? `httpStatus=${metadataOriginStatus.status}` : '',
    metadataOriginDns.ok ? `publicDns=${metadataOriginDns.records.join(',')}` : '',
    metadataOriginStatus.error,
    metadataOriginStatus.previousError,
    metadataOriginDns.error,
    metadataOriginDns.previousError,
  ],
);

const edgeConfigRead = edgeConfig
  ? await readEdgeConfigItem({ edgeConfig, key })
  : { ok: false, status: null, value: '', error: 'missing edge config identifier' };
addFinding(
  findings,
  edgeConfigRead.ok && edgeConfigRead.value ? 'pass' : 'blocker',
  'edge-config:origin',
  edgeConfigRead.ok && edgeConfigRead.value
    ? `Vercel Edge Config contains ${key}: ${edgeConfigRead.value}`
    : `Could not read ${key} from Vercel Edge Config.`,
  [edgeConfigRead.error, edgeConfigRead.command],
);

const originMatches = Boolean(
  metadataOrigin && edgeConfigRead.value && metadataOrigin === edgeConfigRead.value,
);
addFinding(
  findings,
  originMatches ? 'pass' : 'warn',
  'edge-config:matches-tunnel',
  originMatches
    ? 'Vercel Edge Config already points at the recorded quick tunnel.'
    : 'Vercel Edge Config does not point at the recorded quick tunnel.',
  [
    metadataOrigin ? `metadata=${metadataOrigin}` : '',
    edgeConfigRead.value ? `edgeConfig=${edgeConfigRead.value}` : '',
  ],
);

const gatewayHealth = gatewayUrl
  ? await fetchJson(`${gatewayUrl}/_gateway/health?checkOrigin=1`, timeoutMs)
  : { ok: false, status: null, body: null, error: 'missing gateway url' };
const gatewayReady = gatewayHealth.ok && gatewayHealth.body?.ok === true;
addFinding(
  findings,
  gatewayReady ? 'pass' : 'warn',
  'gateway:health',
  gatewayReady
    ? `Woodpecker gateway can reach its configured origin: ${gatewayUrl}`
    : `Woodpecker gateway cannot reach its configured origin: ${gatewayUrl || '<missing>'}`,
  [gatewayHealth.error, gatewayHealth.body ? JSON.stringify(gatewayHealth.body) : ''],
);

const needsRefresh = forceRefresh || !metadataReady || !originMatches || !gatewayReady;

if (hasBlocker(findings)) {
  const report = {
    schemaVersion: 'collab-woodpecker-gateway-origin-ensure/v1',
    ok: false,
    mode: checkOnly ? 'check-only' : 'ensure',
    refreshed: false,
    needsRefresh,
    actions,
    targetUrl,
    gatewayUrl,
    edgeConfig,
    key,
    metadataPath,
    findings,
    checkedAt: new Date().toISOString(),
  };
  await writeReport(reportPath, report);
  console.error('[ensure-woodpecker-gateway-origin] failed before refresh');
  console.error(`report=${reportPath}`);
  process.exit(1);
}

if (!needsRefresh) {
  const report = {
    schemaVersion: 'collab-woodpecker-gateway-origin-ensure/v1',
    ok: true,
    mode: checkOnly ? 'check-only' : 'ensure',
    refreshed: false,
    needsRefresh: false,
    actions,
    targetUrl,
    gatewayUrl,
    edgeConfig,
    key,
    metadataPath,
    findings,
    checkedAt: new Date().toISOString(),
  };
  await writeReport(reportPath, report);
  console.log('[ensure-woodpecker-gateway-origin] ok: existing gateway origin is current');
  console.log(`origin=${edgeConfigRead.value}`);
  console.log(`report=${reportPath}`);
  process.exit(0);
}

if (checkOnly) {
  addFinding(
    findings,
    'blocker',
    'ensure:check-only',
    'Gateway origin needs refresh, but --check-only was requested.',
  );
  const report = {
    schemaVersion: 'collab-woodpecker-gateway-origin-ensure/v1',
    ok: false,
    mode: 'check-only',
    refreshed: false,
    needsRefresh,
    actions,
    targetUrl,
    gatewayUrl,
    edgeConfig,
    key,
    metadataPath,
    findings,
    checkedAt: new Date().toISOString(),
  };
  await writeReport(reportPath, report);
  console.error('[ensure-woodpecker-gateway-origin] refresh required');
  console.error(`report=${reportPath}`);
  process.exit(1);
}

let ensuredOrigin = metadataOrigin;
let refreshed = false;

if (metadataReady && !forceRefresh) {
  addFinding(
    findings,
    'pass',
    'tunnel:reuse-existing',
    'Reusing the recorded quick tunnel because it is still running and published.',
    [metadataOrigin],
  );
} else {
  refreshed = true;

  if (metadata) {
    const stopResult = runNodeScript(STOP_TUNNEL_SCRIPT, [], env);
    actions.push({
      id: 'tunnel:stop-existing',
      ok: stopResult.ok,
      status: stopResult.status,
      stdout: stopResult.stdout,
      stderr: stopResult.stderr,
    });
    addFinding(
      findings,
      stopResult.ok ? 'pass' : 'blocker',
      'tunnel:stop-existing',
      stopResult.ok
        ? 'Stopped stale recorded quick tunnel.'
        : 'Could not stop stale recorded quick tunnel.',
      [stopResult.stderr || stopResult.stdout],
    );
  }

  const startResult = runNodeScript(
    START_TUNNEL_SCRIPT,
    scriptArgs(
      [],
      [
        ['--url', targetUrl],
        ['--timeout-ms', String(Math.max(timeoutMs, 20000))],
      ],
    ),
    env,
  );
  actions.push({
    id: 'tunnel:start',
    ok: startResult.ok,
    status: startResult.status,
    stdout: startResult.stdout,
    stderr: startResult.stderr,
  });
  addFinding(
    findings,
    startResult.ok ? 'pass' : 'blocker',
    'tunnel:start',
    startResult.ok
      ? 'Started a fresh Cloudflare quick tunnel.'
      : 'Could not start a fresh Cloudflare quick tunnel.',
    [startResult.stderr || startResult.stdout],
  );

  const refreshedMetadata = await readJsonIfExists(metadataPath);
  ensuredOrigin = normalizeBaseUrl(refreshedMetadata?.publicUrl);
  const publication = ensuredOrigin
    ? await waitForPublishedOrigin(ensuredOrigin, Math.max(timeoutMs, 20000))
    : {
        ok: false,
        status: { ok: false, status: null, error: 'missing refreshed publicUrl' },
        dns: { ok: false, error: 'missing refreshed publicUrl' },
      };
  addFinding(
    findings,
    ensuredOrigin && publication.ok ? 'pass' : 'blocker',
    'tunnel:refreshed-origin',
    ensuredOrigin && publication.status.ok
      ? `Fresh quick tunnel is reachable: ${ensuredOrigin}`
      : ensuredOrigin && publication.dns.ok
        ? `Fresh quick tunnel is published in public DNS: ${ensuredOrigin}`
        : 'Fresh quick tunnel is not reachable.',
    [
      ensuredOrigin,
      publication.status.ok ? `httpStatus=${publication.status.status}` : '',
      publication.dns.ok ? `publicDns=${publication.dns.records.join(',')}` : '',
      publication.status.error,
      publication.status.previousError,
      publication.dns.error,
      publication.dns.previousError,
    ],
  );
}

if (!hasBlocker(findings) && ensuredOrigin) {
  const updateResult = runNodeScript(
    UPDATE_ORIGIN_SCRIPT,
    scriptArgs(
      [],
      [
        ['--origin', ensuredOrigin],
        ['--edge-config', edgeConfig],
        ['--key', key],
        ['--report-path', '.tmp/ci-woodpecker/gateway-origin-update.json'],
      ],
    ),
    env,
  );
  actions.push({
    id: 'edge-config:update-origin',
    ok: updateResult.ok,
    status: updateResult.status,
    stdout: updateResult.stdout,
    stderr: updateResult.stderr,
  });
  addFinding(
    findings,
    updateResult.ok ? 'pass' : 'blocker',
    'edge-config:update-origin',
    updateResult.ok
      ? 'Updated Vercel Edge Config to the fresh quick tunnel origin.'
      : 'Could not update Vercel Edge Config to the fresh quick tunnel origin.',
    [updateResult.stderr || updateResult.stdout],
  );
}

if (!hasBlocker(findings) && gatewayUrl) {
  const validateResult = runNodeScript(
    VALIDATE_GATEWAY_SCRIPT,
    scriptArgs(
      ['--require-current-tunnel'],
      [
        ['--gateway-url', gatewayUrl],
        ['--edge-config', edgeConfig],
        ['--key', key],
        ['--timeout-ms', timeoutMs],
        ['--report-path', '.tmp/ci-woodpecker/gateway-validation.json'],
      ],
    ),
    env,
  );
  actions.push({
    id: 'gateway:validate',
    ok: validateResult.ok,
    status: validateResult.status,
    stdout: validateResult.stdout,
    stderr: validateResult.stderr,
  });
  addFinding(
    findings,
    validateResult.ok ? 'pass' : 'blocker',
    'gateway:validate',
    validateResult.ok
      ? 'Validated Vercel gateway health against the fresh quick tunnel.'
      : 'Vercel gateway validation failed after origin refresh.',
    [validateResult.stderr || validateResult.stdout],
  );
}

const report = {
  schemaVersion: 'collab-woodpecker-gateway-origin-ensure/v1',
  ok: !hasBlocker(findings),
  mode: 'ensure',
  refreshed,
  needsRefresh,
  origin: ensuredOrigin || edgeConfigRead.value || null,
  targetUrl,
  gatewayUrl,
  edgeConfig,
  key,
  metadataPath,
  actions,
  findings,
  checkedAt: new Date().toISOString(),
};
await writeReport(reportPath, report);

if (!report.ok) {
  console.error('[ensure-woodpecker-gateway-origin] failed');
  console.error(`report=${reportPath}`);
  process.exit(1);
}

console.log('[ensure-woodpecker-gateway-origin] ok: refreshed gateway origin');
console.log(`origin=${report.origin}`);
console.log(`report=${reportPath}`);
