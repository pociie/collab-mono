#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions } from '../local-smoke/local-service-common.mjs';
import { projectRoot, readVercelManifest } from '../vercel/vercel-cli-common.mjs';

const DEFAULT_REPORT_PATH = '.tmp/ci-woodpecker/vercel-secret-sync-trigger.json';
const DEFAULT_GATEWAY_PATH = '/api/operator/sync-woodpecker-secrets';
const DEFAULT_GATEWAY_HOST = 'https://project-7qa0p.vercel.app';

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const dryRun = Boolean(options.dry_run || options.dryRun);
const reportPath = options.report_path || DEFAULT_REPORT_PATH;
const manifest = readVercelManifest();
const gatewayHost = normalizeBaseUrl(
  options.gateway_url ||
    process.env.WOODPECKER_GATEWAY_PUBLIC_HOST ||
    manifest.variables?.find(variable => variable.key === 'WOODPECKER_GATEWAY_PUBLIC_HOST')
      ?.example ||
    DEFAULT_GATEWAY_HOST,
);
const token =
  options.auth_token ||
  options.token ||
  process.env.WOODPECKER_SECRET_SYNC_TOKEN ||
  process.env.CRON_SECRET ||
  '';
const findings = [];

add(
  findings,
  gatewayHost ? 'pass' : 'blocker',
  'vercel-secret-sync:gateway-host',
  gatewayHost
    ? `Gateway host is configured: ${gatewayHost}`
    : 'Gateway host is missing. Pass --gateway-url or set WOODPECKER_GATEWAY_PUBLIC_HOST.',
);
add(
  findings,
  token ? 'pass' : 'blocker',
  'vercel-secret-sync:auth-token',
  token
    ? 'Manual sync authorization token is available.'
    : 'WOODPECKER_SECRET_SYNC_TOKEN or CRON_SECRET is required to trigger the protected Vercel operator endpoint locally.',
);

let endpointSummary = null;
if (!hasBlocker(findings)) {
  const endpoint = new URL(options.path || DEFAULT_GATEWAY_PATH, gatewayHost);
  if (dryRun) endpoint.searchParams.set('dryRun', '1');
  const result = await requestJson(endpoint.toString(), token);
  endpointSummary = result.body;
  add(
    findings,
    result.ok && endpointSummary?.ok ? 'pass' : 'blocker',
    'vercel-secret-sync:endpoint',
    result.ok && endpointSummary?.ok
      ? 'Vercel operator endpoint completed successfully.'
      : `Vercel operator endpoint failed: HTTP ${result.status}`,
    result.message ? [result.message] : [],
  );
}

const summary = {
  schemaVersion: 'collab-vercel-woodpecker-secret-sync-trigger/v1',
  ok: !hasBlocker(findings),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  dryRun,
  gatewayHost: gatewayHost || null,
  endpointSummary,
  findings,
};

await mkdir(path.dirname(path.resolve(projectRoot, reportPath)), { recursive: true });
await writeFile(path.resolve(projectRoot, reportPath), `${JSON.stringify(summary, null, 2)}\n`);

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  render(summary);
}

process.exit(summary.ok ? 0 : 1);

async function requestJson(url, token) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });
    const text = await response.text();
    const body = text ? JSON.parse(text) : null;
    return {
      ok: response.ok,
      status: response.status,
      body,
      message: body?.findings?.find(finding => finding.status === 'blocker')?.message || '',
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      body: null,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

function render(summary) {
  console.log(
    `[trigger-vercel-woodpecker-secret-sync] ok=${summary.ok} dryRun=${summary.dryRun} passes=${summary.passes} warnings=${summary.warnings} blockers=${summary.blockers}`,
  );
  console.log(`[trigger-vercel-woodpecker-secret-sync] report=${reportPath}`);
  for (const finding of summary.findings) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence ?? []) console.log(`        - ${evidence}`);
  }
}

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence: evidence.filter(Boolean) });
}

function hasBlocker(findings) {
  return findings.some(finding => finding.status === 'blocker');
}

function normalizeBaseUrl(value) {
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
