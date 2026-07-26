import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cicdLocalPaths, cicdManifests } from '../../script-paths.mjs';
import { readEnvFile } from '../local-smoke/local-service-common.mjs';

export const projectRoot = resolve(new URL('../../../..', import.meta.url).pathname);
export const defaultManifestPath = cicdManifests.woodpeckerRepositorySecrets;
export const defaultEnvFile = cicdLocalPaths.woodpeckerEnv;

export function readJson(filePath) {
  return JSON.parse(readFileSync(resolve(projectRoot, filePath), 'utf8'));
}

export function readManifest(manifestPath = defaultManifestPath) {
  const manifest = readJson(manifestPath);
  return {
    ...manifest,
    secrets: Array.isArray(manifest.secrets) ? manifest.secrets : [],
  };
}

export async function loadOperatorEnv(envFile = defaultEnvFile) {
  const envFileExists = existsSync(resolve(projectRoot, envFile));
  const fileEnv = envFileExists ? await readEnvFile(envFile) : {};
  return {
    env: { ...fileEnv, ...process.env },
    envFile,
    envFileExists,
    envSource: envFileExists ? `${envFile} + process.env` : 'process.env',
  };
}

export function normalizeBaseUrl(value) {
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

export function resolveWoodpeckerServer(env) {
  return normalizeBaseUrl(
    env.WOODPECKER_SERVER || env.WOODPECKER_GATEWAY_PUBLIC_HOST || env.WOODPECKER_HOST,
  );
}

export function deriveRepoFullName() {
  const remote = spawnSync('git', ['remote', 'get-url', 'origin'], {
    cwd: projectRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (remote.status !== 0) return '';
  const value = remote.stdout.trim();
  const match = value.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+)(?:\.git)?$/);
  if (!match?.groups) return '';
  return `${match.groups.owner}/${match.groups.repo}`;
}

export function commandPath(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    cwd: projectRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : '';
}

export function runWoodpecker(args, env = process.env) {
  return spawnSync('woodpecker-cli', args, {
    cwd: projectRoot,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export function secretNamesFromListOutput(output) {
  return new Set(
    output
      .split(/\r?\n/)
      .map(line => line.trim().split(/\s+/, 1)[0])
      .filter(Boolean),
  );
}

export function sourceEnvNames(secret) {
  if (Array.isArray(secret.sourceEnv)) return secret.sourceEnv;
  return secret.sourceEnv ? [secret.sourceEnv] : [];
}

export function sourceValue(secret, env) {
  for (const key of sourceEnvNames(secret)) {
    if (env[key]?.trim()) return { key, value: env[key] };
  }
  return { key: sourceEnvNames(secret)[0] ?? '', value: '' };
}

export function addFinding(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence: evidence.filter(Boolean) });
}

export function summarize({ findings, schemaVersion, extra = {} }) {
  return {
    schemaVersion,
    ok: findings.every(finding => finding.status !== 'blocker'),
    blockers: findings.filter(finding => finding.status === 'blocker').length,
    warnings: findings.filter(finding => finding.status === 'warn').length,
    passes: findings.filter(finding => finding.status === 'pass').length,
    ...extra,
    findings,
  };
}

export function renderFindings(findings) {
  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of [...findings].sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence ?? []) {
      console.log(`        - ${evidence}`);
    }
  }
}

export function redact(value) {
  return value ? '<set>' : '<empty>';
}
