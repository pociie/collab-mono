#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { parseOptions, readEnvFile } from './local-service-common.mjs';

function run(command, args) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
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

function deriveRepoFullName() {
  const remote = run('git', ['remote', 'get-url', 'origin']);
  if (remote.status !== 0) return '';
  const value = remote.stdout.trim();
  const match = value.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+)(?:\.git)?$/);
  if (!match?.groups) return '';
  return `${match.groups.owner}/${match.groups.repo}`;
}

function fail(messages) {
  for (const message of messages) {
    console.error(`[sync-turborepo-remote-cache-secrets] ${message}`);
  }
  process.exit(1);
}

function secretNamesFromListOutput(output) {
  return new Set(
    output
      .split(/\r?\n/)
      .map(line => line.trim().split(/\s+/, 1)[0])
      .filter(Boolean),
  );
}

function syncSecret({ server, token, repoFullName, name, value, exists }) {
  const command = exists ? 'update' : 'add';
  const result = run('woodpecker-cli', [
    '--server',
    server,
    '--token',
    token,
    'repo',
    'secret',
    command,
    repoFullName,
    '--name',
    name,
    '--value',
    value,
    '--event',
    'push',
    '--event',
    'pull_request',
  ]);

  if (result.status !== 0) {
    fail([
      `Failed to ${command} Woodpecker secret: ${name}`,
      result.stderr.trim() || result.stdout.trim() || `exit code ${result.status}`,
    ]);
  }

  const verb = command === 'update' ? 'updated' : 'added';
  console.log(`[sync-turborepo-remote-cache-secrets] ${verb} ${name}`);
}

const options = parseOptions(process.argv.slice(2));
const envFile =
  options.woodpecker_env || options.env_file || 'config/ci/woodpecker/woodpecker.env';
const repoFullName = options.repo || deriveRepoFullName();

if (!existsSync(envFile)) {
  fail([`Woodpecker env file is missing: ${envFile}`]);
}

const fileEnv = await readEnvFile(envFile);
const server = normalizeBaseUrl(process.env.WOODPECKER_SERVER || fileEnv.WOODPECKER_HOST);
const token = process.env.WOODPECKER_TOKEN || fileEnv.WOODPECKER_TOKEN || '';
const turboToken = process.env.TURBO_TOKEN || fileEnv.TURBO_TOKEN || '';
const turboTeam = process.env.TURBO_TEAM || fileEnv.TURBO_TEAM || '';
const githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || fileEnv.GITHUB_TOKEN || fileEnv.GH_TOKEN || '';
const localDeployRoot = process.env.COLLAB_LOCAL_DEPLOY_ROOT || fileEnv.COLLAB_LOCAL_DEPLOY_ROOT || '';

const missing = [];
if (!server) missing.push('WOODPECKER_HOST or WOODPECKER_SERVER');
if (!token) missing.push('WOODPECKER_TOKEN');
if (!repoFullName) missing.push('repository full name');
if (!turboToken) missing.push('TURBO_TOKEN');
if (!turboTeam) missing.push('TURBO_TEAM');
if (!githubToken) missing.push('GITHUB_TOKEN or GH_TOKEN');
if (!localDeployRoot) missing.push('COLLAB_LOCAL_DEPLOY_ROOT');
if (missing.length > 0) {
  fail([`Missing required value(s): ${missing.join(', ')}`]);
}

const list = run('woodpecker-cli', [
  '--server',
  server,
  '--token',
  token,
  'repo',
  'secret',
  'ls',
  repoFullName,
  '--format',
  '{{ .Name }}\n',
]);

if (list.status !== 0) {
  const evidence = list.stderr.trim() || list.stdout.trim() || `exit code ${list.status}`;
  fail([
    evidence.includes('client error 401')
      ? 'Could not list Woodpecker secrets because WOODPECKER_TOKEN was rejected. Refresh the token in config/ci/woodpecker/woodpecker.env.'
      : `Could not list Woodpecker secrets for ${repoFullName}. Is the repository active?`,
    evidence,
  ]);
}

const existingNames = secretNamesFromListOutput(list.stdout);
syncSecret({
  server,
  token,
  repoFullName,
  name: 'turbo_token',
  value: turboToken,
  exists: existingNames.has('turbo_token'),
});
syncSecret({
  server,
  token,
  repoFullName,
  name: 'turbo_team',
  value: turboTeam,
  exists: existingNames.has('turbo_team'),
});
syncSecret({
  server,
  token,
  repoFullName,
  name: 'github_token',
  value: githubToken,
  exists: existingNames.has('github_token'),
});
syncSecret({
  server,
  token,
  repoFullName,
  name: 'local_deploy_root',
  value: localDeployRoot,
  exists: existingNames.has('local_deploy_root'),
});

console.log('[sync-turborepo-remote-cache-secrets] ok');
