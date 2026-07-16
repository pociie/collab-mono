#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions, readEnvFile } from './local-service-common.mjs';

function commandPath(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : '';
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

function deriveRepoFullName() {
  const remote = spawnSync('git', ['remote', 'get-url', 'origin'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (remote.status !== 0) return '';
  const value = remote.stdout.trim();
  const match = value.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+)(?:\.git)?$/);
  if (!match?.groups) return '';
  return `${match.groups.owner}/${match.groups.repo}`;
}

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence });
}

function render(findings) {
  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of [...findings].sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence) {
      console.log(`        - ${evidence}`);
    }
  }
}

function activeFromRepoShowTable(stdout, repoFullName) {
  for (const line of stdout.trim().split(/\r?\n/)) {
    const columns = line.trim().split(/\s+/);
    if (columns[0] !== repoFullName) continue;
    return columns[5] === 'yes' || columns[5] === 'true';
  }
  return null;
}

function failIfStrict(findings, strict) {
  if (!strict) return;
  if (findings.some(finding => finding.status === 'blocker')) {
    process.exit(1);
  }
}

async function finish({ findings, strict, outputJson, reportPath, envFile, repoFullName }) {
  const summary = {
    schemaVersion: 'collab-woodpecker-repository-verification/v1',
    ok: !findings.some(finding => finding.status === 'blocker'),
    blockers: findings.filter(finding => finding.status === 'blocker').length,
    warnings: findings.filter(finding => finding.status === 'warn').length,
    passes: findings.filter(finding => finding.status === 'pass').length,
    envFile,
    repoFullName,
    findings,
  };

  if (reportPath) {
    const absoluteReportPath = path.resolve(process.cwd(), reportPath);
    await mkdir(path.dirname(absoluteReportPath), { recursive: true });
    await writeFile(absoluteReportPath, `${JSON.stringify(summary, null, 2)}\n`);
  }

  if (outputJson) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    if (reportPath) {
      console.log(`[verify-woodpecker-repository] report=${reportPath}`);
    }
    render(findings);
  }

  failIfStrict(findings, strict);
}

const options = parseOptions(process.argv.slice(2));
const envFile =
  options.woodpecker_env || options.env_file || 'config/ci/woodpecker/woodpecker.env';
const strict = Boolean(options.strict);
const outputJson = Boolean(options.json);
const reportPath = options.report_path;
const repoFullName = options.repo || deriveRepoFullName();
const findings = [];

if (!existsSync(envFile)) {
  add(findings, 'blocker', 'woodpecker:env', `Woodpecker env file is missing: ${envFile}`);
  await finish({ findings, strict, outputJson, reportPath, envFile, repoFullName });
  process.exit(0);
}

const env = await readEnvFile(envFile);
const server = normalizeBaseUrl(process.env.WOODPECKER_SERVER || env.WOODPECKER_HOST);
const token = process.env.WOODPECKER_TOKEN || env.WOODPECKER_TOKEN || '';

add(
  findings,
  server ? 'pass' : 'blocker',
  'woodpecker:server',
  server ? `Woodpecker server is configured: ${server}` : 'WOODPECKER_HOST or WOODPECKER_SERVER is missing.',
);

add(
  findings,
  repoFullName ? 'pass' : 'blocker',
  'woodpecker:repo-name',
  repoFullName
    ? `Repository full name resolved: ${repoFullName}`
    : 'Repository full name could not be resolved. Pass --repo owner/name.',
);

const cliPath = commandPath('woodpecker-cli');
add(
  findings,
  cliPath ? 'pass' : 'blocker',
  'woodpecker:cli',
  cliPath ? `woodpecker-cli is available at ${cliPath}` : 'woodpecker-cli is not installed.',
);

if (!token) {
  add(
    findings,
    'blocker',
    'woodpecker:token',
    'WOODPECKER_TOKEN is not set, so repository activation cannot be verified through the CLI.',
    [
      'Log in to the Woodpecker UI after GitHub OAuth setup.',
      'Create or copy a Woodpecker user token.',
      'Run: WOODPECKER_TOKEN=<token> npm run ci:woodpecker:verify-repo',
    ],
  );
  await finish({ findings, strict, outputJson, reportPath, envFile, repoFullName });
  process.exit(0);
}

if (server && repoFullName && cliPath) {
  const show = spawnSync(
    'woodpecker-cli',
    ['--server', server, '--token', token, 'repo', 'show', '--output', 'json', repoFullName],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  if (show.status !== 0) {
    const evidence = show.stderr.trim() || show.stdout.trim() || `exit code ${show.status}`;
    const unauthorized = evidence.includes('client error 401');
    add(
      findings,
      'blocker',
      unauthorized ? 'woodpecker:token-invalid' : 'woodpecker:repo-show',
      unauthorized
        ? 'Woodpecker repository lookup failed because the user token was rejected.'
        : 'Woodpecker repository lookup failed.',
      [evidence],
    );
  } else {
      let repo = null;
      let tableActive = null;
      try {
        repo = JSON.parse(show.stdout);
      } catch {
        tableActive = activeFromRepoShowTable(show.stdout, repoFullName);
        add(
          findings,
          tableActive === null ? 'warn' : 'pass',
          'woodpecker:repo-output',
          tableActive === null
            ? 'Repository lookup succeeded, but JSON output could not be parsed.'
            : 'Repository lookup used CLI table output; active state was parsed from the table.',
          [show.stdout.trim().slice(0, 500)],
        );
      }

      const isActive = repo?.active ?? repo?.isActive ?? repo?.IsActive ?? tableActive;
      add(
        findings,
        isActive === true ? 'pass' : 'blocker',
      'woodpecker:repo-active',
      isActive === true
        ? 'Repository is active in Woodpecker.'
        : 'Repository is not proven active in Woodpecker.',
      repo ? [`id=${repo.id ?? repo.ID ?? '<unknown>'}`] : [],
    );
  }
}

await finish({ findings, strict, outputJson, reportPath, envFile, repoFullName });
