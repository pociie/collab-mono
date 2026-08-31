#!/usr/bin/env node

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  governancePolicyTools,
  governanceToolBinaryPath,
  governanceToolPathEnv,
} from '../../toolchain/governance-policy-tool-paths.mjs';

const projectRoot = resolve('.');
const outputPath = resolve(projectRoot, '.tmp/governance/openssf-scorecard/scorecard.json');
const toolEnv = {
  ...process.env,
  PATH: governanceToolPathEnv(process.env.PATH),
};
const repo = resolveRepository();
const shouldRun = process.env.GOVERNANCE_RUN_OPENSSF === '1';
const requireCli = process.env.GOVERNANCE_REQUIRE_POLICY_CLI === '1';
const token = process.env.GITHUB_AUTH_TOKEN ?? process.env.GITHUB_TOKEN ?? '';
const scorecardTool = governancePolicyTools.find(tool => tool.name === 'scorecard');
const version = resolveCommand('scorecard');

let raw = null;
let runResult = null;
if (shouldRun && version.ok) {
  runResult = spawnSync(version.path, ['--repo', repo, '--format', 'json'], {
    cwd: projectRoot,
    env: token
      ? {
          ...toolEnv,
          GITHUB_AUTH_TOKEN: token,
        }
      : toolEnv,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 16,
  });
  try {
    raw = runResult.stdout ? JSON.parse(runResult.stdout) : null;
  } catch {
    raw = null;
  }
}

const executionFailed = shouldRun && version.ok && (runResult?.status !== 0 || !raw);
const missingRequiredCli = requireCli && !version.ok;
const stderr = sanitize(runResult?.stderr?.trim() ?? version.stderr?.trim() ?? '');
const failureCategory = categorizeFailure(stderr);
const status = !version.ok
  ? 'cli-unavailable'
  : shouldRun
    ? !executionFailed
      ? 'executed'
      : 'execution-failed'
    : 'skipped-by-default';
const checks =
  raw?.checks?.map(check => ({
    name: check.name,
    score: check.score,
    reason: check.reason,
  })) ?? [];
const report = {
  tool: 'OpenSSF Scorecard',
  reportOnly: true,
  repo,
  subject: {
    repository: repositoryIdentity(repo),
    branch:
      process.env.CI_COMMIT_SOURCE_BRANCH ??
      process.env.CI_COMMIT_BRANCH ??
      gitValue(['branch', '--show-current']),
    gitSha: process.env.CI_COMMIT_SHA ?? gitValue(['rev-parse', 'HEAD']) ?? 'unresolved',
  },
  status,
  ok: !missingRequiredCli && !(requireCli && executionFailed),
  cliAvailable: version.ok,
  cliPath: version.path,
  cliVersion: scorecardVersion(version.stdout || version.stderr),
  cliRequired: requireCli,
  runRequested: shouldRun,
  reason: !version.ok
    ? requireCli
      ? 'scorecard CLI is required for governance policy tooling but is not available'
      : 'scorecard CLI is not installed locally; use the governance policy installer before collecting live results'
    : shouldRun
      ? executionFailed
        ? failureCategory === 'github-token-scope-insufficient'
          ? 'scorecard CLI execution failed because the GitHub token cannot access a required GitHub API resource'
          : failureCategory === 'repo-unreachable'
            ? 'scorecard CLI execution failed because the repository could not be reached'
            : 'scorecard CLI execution failed; inspect sanitized stderr for runtime details'
        : null
      : 'set GOVERNANCE_RUN_OPENSSF=1 to run the local CLI and collect live scorecard evidence',
  failureCategory,
  aggregateScore: raw?.score ?? null,
  checks,
  normalizedPolicyInput: normalizePolicyInput({
    repo,
    status,
    aggregateScore: raw?.score ?? null,
    checks,
    failureCategory,
  }),
  stderr,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`[openssf scorecard] ${report.status}`);

if (!report.ok) {
  process.exitCode = 1;
}

function resolveCommand(command) {
  const fixedPath =
    command === 'scorecard' && scorecardTool ? governanceToolBinaryPath(scorecardTool) : null;
  if (fixedPath && existsSync(fixedPath)) {
    const fixedResult = spawnSync(fixedPath, ['version'], {
      cwd: projectRoot,
      env: toolEnv,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (fixedResult.status === 0) {
      return {
        ok: true,
        path: fixedPath,
        stdout: fixedResult.stdout.trim(),
        stderr: fixedResult.stderr.trim(),
      };
    }
  }

  const pathResult = spawnSync('sh', ['-lc', `command -v ${command}`], {
    cwd: projectRoot,
    env: toolEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const commandPath = pathResult.status === 0 ? pathResult.stdout.trim() : null;
  if (!commandPath) {
    return { ok: false, path: null, stdout: '', stderr: pathResult.stderr.trim() };
  }
  const result = spawnSync(commandPath, ['version'], {
    cwd: projectRoot,
    env: toolEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    ok: result.status === 0,
    path: commandPath,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
}

function firstLine(text) {
  return text?.split(/\r?\n/).find(Boolean) ?? null;
}

function scorecardVersion(text) {
  return text?.match(/^GitVersion:\s*(.+)$/m)?.[1] ?? firstLine(text);
}

function sanitize(text) {
  let sanitized = text;
  for (const secret of [process.env.GITHUB_AUTH_TOKEN, process.env.GITHUB_TOKEN]) {
    if (secret) sanitized = sanitized.split(secret).join('[redacted]');
  }
  return sanitized;
}

function resolveRepository() {
  const configured =
    process.env.GOVERNANCE_OPENSSF_REPO ?? process.env.CI_REPO ?? process.env.CI_REPO_NAME;
  if (!configured) return 'github.com/pociie/collab-mono';
  return configured.startsWith('github.com/') || configured.startsWith('https://')
    ? configured
    : `github.com/${configured}`;
}

function repositoryIdentity(value) {
  return value.replace(/^https:\/\/github\.com\//, '').replace(/^github\.com\//, '');
}

function gitValue(args) {
  const result = spawnSync('git', args, { cwd: projectRoot, encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() || null : null;
}

function categorizeFailure(stderr) {
  if (!stderr) return null;
  if (stderr.includes('Resource not accessible by personal access token')) {
    return 'github-token-scope-insufficient';
  }
  if (stderr.includes('repo unreachable') || stderr.includes('404 Not Found')) {
    return 'repo-unreachable';
  }
  if (stderr.includes('GitHub token env var is not set')) {
    return 'github-token-missing';
  }
  return 'unknown';
}

function normalizePolicyInput({ repo, status, aggregateScore, checks, failureCategory }) {
  return {
    score: aggregateScore,
    checks: Object.fromEntries(checks.map(check => [check.name, check.score])),
    repo,
    runContext: resolveRunContext(),
    status,
    failureCategory,
  };
}

function resolveRunContext() {
  if (process.env.GOVERNANCE_OPENSSF_RUN_CONTEXT) {
    return process.env.GOVERNANCE_OPENSSF_RUN_CONTEXT;
  }
  if (process.env.CI === 'woodpecker' || process.env.WOODPECKER === 'true') {
    return 'woodpecker';
  }
  return 'local';
}
