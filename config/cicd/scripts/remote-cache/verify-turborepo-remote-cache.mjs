#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions } from '../local-smoke/local-service-common.mjs';

const DEFAULT_REPORT_PATH = '.tmp/ci-turborepo/remote-cache-verification.json';
const DEFAULT_TASK = 'build';
const DEFAULT_FILTER = '@collab/woodpecker-gateway';

const options = parseOptions(process.argv.slice(2));
const task = options.task || DEFAULT_TASK;
const filter = options.filter || DEFAULT_FILTER;
const repeat = Number(options.repeat || 2);
const reportPath = options.report_path || DEFAULT_REPORT_PATH;
const outputJson = Boolean(options.json);
const woodpecker = Boolean(options.woodpecker);
const requireRemoteCache = Boolean(options.require_remote_cache || woodpecker);
const requireRemoteHit = Boolean(options.require_remote_hit);
const findings = [];
const runs = [];

add(
  findings,
  process.env.TURBO_TOKEN ? 'pass' : requireRemoteCache ? 'blocker' : 'warn',
  'turbo-remote-cache:token',
  process.env.TURBO_TOKEN
    ? 'TURBO_TOKEN is present for Turborepo Remote Cache.'
    : 'TURBO_TOKEN is missing, so Vercel Remote Cache cannot be used by this process.',
);

add(
  findings,
  process.env.TURBO_TEAM ? 'pass' : requireRemoteCache ? 'blocker' : 'warn',
  'turbo-remote-cache:team',
  process.env.TURBO_TEAM
    ? 'TURBO_TEAM is present for Turborepo Remote Cache.'
    : 'TURBO_TEAM is missing, so Vercel Remote Cache cannot resolve the cache namespace.',
);

const turboVersion = run('npm', ['exec', '--offline', '--', 'turbo', '--version']);
add(
  findings,
  turboVersion.status === 0 ? 'pass' : 'blocker',
  'turbo-remote-cache:cli',
  turboVersion.status === 0
    ? `Turborepo CLI is available: ${turboVersion.stdout.trim() || turboVersion.stderr.trim()}`
    : 'Turborepo CLI is not available.',
  turboVersion.status === 0 ? [] : [trimOutput(turboVersion)],
);

if (!hasBlocker(findings)) {
  for (let index = 0; index < repeat; index += 1) {
    const runResult = runTurbo({ task, filter });
    runs.push(runResult);
    add(
      findings,
      runResult.exitCode === 0 ? 'pass' : 'blocker',
      `turbo-remote-cache:run:${index + 1}`,
      runResult.exitCode === 0
        ? `Turbo ${task} verification run ${index + 1} completed.`
        : `Turbo ${task} verification run ${index + 1} failed.`,
      runResult.exitCode === 0 ? [] : [runResult.output.slice(0, 1200)],
    );
  }
}

const completedRuns = runs.filter(runResult => runResult.exitCode === 0);
const remoteDisabledRuns = completedRuns.filter(runResult => runResult.remoteDisabled);
const remoteEnabledRuns = completedRuns.filter(runResult => runResult.remoteEnabled);
const remoteSourceTasks = completedRuns.flatMap(runResult =>
  runResult.tasks.filter(taskResult => taskResult.cache?.source === 'REMOTE'),
);
const cacheHitTasks = completedRuns.flatMap(runResult =>
  runResult.tasks.filter(taskResult => taskResult.cache?.status === 'HIT'),
);

if (completedRuns.length > 0) {
  add(
    findings,
    remoteDisabledRuns.length === 0 ? 'pass' : requireRemoteCache ? 'blocker' : 'warn',
    'turbo-remote-cache:enabled',
    remoteDisabledRuns.length === 0
      ? 'Turbo output did not report Remote caching disabled.'
      : 'Turbo reported Remote caching disabled for one or more verification runs.',
    remoteDisabledRuns.map(runResult => `run=${runResult.index}`),
  );

  add(
    findings,
    cacheHitTasks.length > 0 ? 'pass' : 'warn',
    'turbo-remote-cache:cache-hit',
    cacheHitTasks.length > 0
      ? `Turbo reported ${cacheHitTasks.length} cached task result(s).`
      : 'Turbo did not report a cache hit during this verification run.',
  );

  add(
    findings,
    remoteSourceTasks.length > 0 ? 'pass' : requireRemoteHit ? 'blocker' : 'warn',
    'turbo-remote-cache:remote-hit',
    remoteSourceTasks.length > 0
      ? `Turbo restored ${remoteSourceTasks.length} task result(s) from remote cache.`
      : 'Turbo did not report a task restored from remote cache in the run summary.',
  );
}

const summary = {
  schemaVersion: 'collab-turborepo-remote-cache-verification/v1',
  ok: !hasBlocker(findings),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  task,
  filter,
  repeat,
  woodpecker,
  requireRemoteCache,
  requireRemoteHit,
  generatedAt: new Date().toISOString(),
  runs,
  findings,
};

await mkdir(path.dirname(path.resolve(reportPath)), { recursive: true });
await writeFile(path.resolve(reportPath), `${JSON.stringify(summary, null, 2)}\n`);

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(
    `[verify-turborepo-remote-cache] ok=${summary.ok} passes=${summary.passes} warnings=${summary.warnings} blockers=${summary.blockers}`,
  );
  console.log(`[verify-turborepo-remote-cache] report=${reportPath}`);
  render(findings);
}

process.exit(summary.ok ? 0 : 1);

function runTurbo({ task, filter }) {
  const result = run('npm', [
    'exec',
    '--offline',
    '--',
    'turbo',
    'run',
    task,
    `--filter=${filter}`,
    '--summarize',
    '--output-logs=full',
  ]);
  const output = `${result.stdout}\n${result.stderr}`;
  const summaryPath = summaryPathFromOutput(output);
  const turboSummary =
    summaryPath && existsSync(summaryPath) ? JSON.parse(readFileSync(summaryPath, 'utf8')) : null;
  const tasks = Array.isArray(turboSummary?.tasks) ? turboSummary.tasks : [];
  return {
    index: runs.length + 1,
    command: `npm exec --offline -- turbo run ${task} --filter=${filter} --summarize --output-logs=full`,
    exitCode: result.status ?? 1,
    remoteDisabled: /Remote caching disabled/i.test(output),
    remoteEnabled:
      !/Remote caching disabled/i.test(output) &&
      Boolean(process.env.TURBO_TOKEN && process.env.TURBO_TEAM),
    summaryPath: summaryPath ? path.relative(process.cwd(), summaryPath) : null,
    execution: turboSummary?.execution ?? null,
    tasks: tasks.map(taskResult => ({
      taskId: taskResult.taskId,
      package: taskResult.package,
      task: taskResult.task,
      hash: taskResult.hash,
      cache: taskResult.cache ?? null,
    })),
    output: sanitizeTurboOutput(output),
  };
}

function run(command, args) {
  return spawnSync(command, args, {
    cwd: process.cwd(),
    env: process.env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function summaryPathFromOutput(output) {
  const match = output.match(/Summary:\s+(.+\.json)\s*$/m);
  if (!match) return '';
  return path.resolve(match[1].trim());
}

function sanitizeTurboOutput(output) {
  return output
    .split(/\r?\n/)
    .filter(line => !line.includes(process.env.TURBO_TOKEN || '__NO_TURBO_TOKEN__'))
    .slice(-80)
    .join('\n')
    .trim();
}

function trimOutput(result) {
  return `${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim();
}

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence: evidence.filter(Boolean) });
}

function hasBlocker(findings) {
  return findings.some(finding => finding.status === 'blocker');
}

function render(findings) {
  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of [...findings].sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence ?? []) console.log(`        - ${evidence}`);
  }
}
