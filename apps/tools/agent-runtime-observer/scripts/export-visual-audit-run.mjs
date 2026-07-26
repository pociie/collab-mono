import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);
const shouldRunAudit = args.includes('--run');
const runId = args.find(arg => !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const comparisonRoot = path.join(
  repoRoot,
  'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison',
);
const scorecardPath = path.join(comparisonRoot, 'component-scorecard.json');
const preflightPath = path.join(comparisonRoot, 'preflight-report.json');
const visualAuditRunPath = path.join(runDir, 'visual-audit-run.json');

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

function runVisualAudit() {
  return new Promise(resolve => {
    const child = spawn('npm', ['run', '--silent', 'observer:visual-audit'], {
      cwd: repoRoot,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', chunk => {
      stderr += chunk.toString();
    });
    child.on('close', code => {
      resolve({ code, stdout, stderr });
    });
  });
}

function parseAuditStdout(stdout) {
  const firstBrace = stdout.indexOf('{');
  const lastBrace = stdout.lastIndexOf('}');
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    return null;
  }

  try {
    return JSON.parse(stdout.slice(firstBrace, lastBrace + 1));
  } catch {
    return null;
  }
}

const commandResult = shouldRunAudit ? await runVisualAudit() : null;
const parsedAudit = commandResult ? parseAuditStdout(commandResult.stdout) : null;
const [scorecard, preflight] = await Promise.all([
  readJson(scorecardPath),
  readJson(preflightPath),
]);

const failedChecks = parsedAudit?.checks?.filter(check => check.status === 'fail') ?? [];
const summary = {
  schemaVersion: 'visual-audit-run/v1',
  id: 'visual-audit-run-initial-preview-scaffold',
  runId,
  mode: shouldRunAudit ? 'executed' : 'read-existing',
  status: shouldRunAudit
    ? commandResult.code === 0
      ? 'pass'
      : 'fail'
    : (preflight.summary?.status ?? 'pass'),
  command: 'npm run --silent observer:visual-audit',
  generatedAt: new Date().toISOString(),
  scorecardPath: path.relative(repoRoot, scorecardPath),
  scorecardGeneratedAt: scorecard.generatedAt,
  scorecardComponentCount: scorecard.scorecard.length,
  preflightPath: path.relative(repoRoot, preflightPath),
  preflightGeneratedAt: preflight.generatedAt,
  preflightStatus: preflight.summary?.status ?? 'unknown',
  preflightComponentCount: preflight.summary?.componentCount ?? null,
  preflightReviewComponentCount: preflight.summary?.reviewComponentCount ?? null,
  auditCheckCount: parsedAudit?.checks?.length ?? null,
  failedCheckCount: failedChecks.length,
  failedCheckNames: failedChecks.map(check => check.name),
  stdoutCaptured: shouldRunAudit,
  stderrCaptured: shouldRunAudit && Boolean(commandResult.stderr.trim()),
  reviewArtifacts: [
    path.relative(repoRoot, scorecardPath),
    path.relative(repoRoot, preflightPath),
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/',
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/',
  ],
  notes: [
    shouldRunAudit
      ? 'Visual audit command was executed before exporting this run summary.'
      : 'Visual audit command was not executed by this summary export; existing scorecard and preflight artifacts were read.',
    'Use --run to execute npm run --silent observer:visual-audit before exporting this summary.',
  ],
};

await writeFile(visualAuditRunPath, `${JSON.stringify(summary, null, 2)}\n`);

console.log(`visual audit run summary exported: ${path.relative(repoRoot, visualAuditRunPath)}`);
