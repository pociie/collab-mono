import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const sourceScript = path.join(scriptDir, 'apply-source-patch-plan.mjs');
const approvalPath = path.join(runDir, 'source-apply-approval.json');
const reportPath = path.join(runDir, 'source-apply-guard-report.json');
const expectedGuardMessage =
  'Writing source files requires source-apply-approval.json status to be approved.';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function runAttempt(mode, args) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [sourceScript, runId, ...args], {
      cwd: repoRoot,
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
    child.on('close', exitCode => {
      const combinedOutput = `${stdout}\n${stderr}`;
      resolve({
        mode,
        command: `node apps/tools/agent-runtime-observer/scripts/apply-source-patch-plan.mjs ${runId} ${args.join(' ')}`,
        expectedToFail: true,
        exitCode,
        blocked: exitCode !== 0,
        matchedApprovalGuard: combinedOutput.includes(expectedGuardMessage),
        outputSnippet: combinedOutput.replace(/\s+/g, ' ').trim().slice(0, 260),
      });
    });
  });
}

const approval = JSON.parse(await readFile(approvalPath, 'utf8'));
assert(
  approval.schemaVersion === 'source-apply-approval/v1',
  'Source approval must use source-apply-approval/v1.',
);
assert(approval.runId === runId, 'Source approval must reference the current run id.');

const attempts = await Promise.all([
  runAttempt('apply', ['--apply', '--confirm-source-apply']),
  runAttempt('revert', ['--revert', '--apply', '--confirm-source-revert']),
]);

const status = attempts.every(attempt => attempt.blocked && attempt.matchedApprovalGuard)
  ? 'pass'
  : 'fail';
const report = {
  schemaVersion: 'source-apply-guard-report/v1',
  id: 'source-apply-guard-report-initial-preview-scaffold',
  runId,
  sourceApprovalId: approval.id,
  sourcePatchPlanId: approval.sourcePatchPlanId,
  approvalStatus: approval.status,
  status,
  generatedAt: new Date().toISOString(),
  expectedGuardMessage,
  attempts,
  notes: [
    'Pending coordinator approval must block destructive source apply and revert before any source file is modified.',
    'This report intentionally invokes destructive command shapes and expects them to fail while source-apply-approval.json is pending.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
assert(
  status === 'pass',
  'Source apply guard report failed. Destructive apply/revert was not consistently blocked.',
);

console.log(`source apply guard report exported: ${path.relative(repoRoot, reportPath)}`);
