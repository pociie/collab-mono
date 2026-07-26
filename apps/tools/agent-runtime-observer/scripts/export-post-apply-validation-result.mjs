import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-11-figma-settings-evidence-discovery';
const runDir = `resources/artifacts/design-editor/runs/${runId}`;
const outputPath = `${runDir}/validation-result.json`;

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

function artifact(filename) {
  return `${runDir}/${filename}`;
}

function check(id, passed, evidence) {
  return {
    id,
    status: passed ? 'pass' : 'fail',
    evidence,
  };
}

const [
  sourcePlan,
  sourceApproval,
  sourceApplyWorkReport,
  visualAuditRun,
  scoreDeltaSummary,
  scoreDeltaComparison,
  schemaValidation,
] = await Promise.all([
  readJson(artifact('source-patch-plan.json')),
  readJson(artifact('source-apply-approval.json')),
  readJson(artifact('source-apply-work-report.json')),
  readJson(artifact('visual-audit-run.json')),
  readJson(artifact('score-delta-summary.json')),
  readJson(artifact('score-delta-comparison.json')),
  readJson(artifact('schema-validation-report.json')),
]);

const checks = [
  check(
    'source-apply-approved',
    sourceApproval.schemaVersion === 'source-apply-approval/v1' &&
      sourceApproval.status === 'approved' &&
      sourceApproval.approvedModes.includes('apply'),
    artifact('source-apply-approval.json'),
  ),
  check(
    'non-reverted-source-apply-recorded',
    sourceApplyWorkReport.schemaVersion === 'source-apply-work-report/v1' &&
      sourceApplyWorkReport.mode === 'apply' &&
      sourceApplyWorkReport.status === 'pass' &&
      sourceApplyWorkReport.destructiveWriteRequested === true &&
      sourceApplyWorkReport.destructiveWriteAllowed === true &&
      sourceApplyWorkReport.changedOperations > 0,
    artifact('source-apply-work-report.json'),
  ),
  check(
    'visual-audit-executed',
    visualAuditRun.schemaVersion === 'visual-audit-run/v1' &&
      visualAuditRun.runId === runId &&
      visualAuditRun.mode === 'executed' &&
      visualAuditRun.status === 'pass',
    artifact('visual-audit-run.json'),
  ),
  check(
    'score-movement-recorded',
    scoreDeltaSummary.schemaVersion === 'score-delta-summary/v1' &&
      scoreDeltaSummary.status === 'source-applied' &&
      scoreDeltaSummary.changedOperations > 0 &&
      scoreDeltaComparison.schemaVersion === 'score-delta-comparison/v1' &&
      scoreDeltaComparison.sourceApplyStatus === 'source-applied',
    artifact('score-delta-comparison.json'),
  ),
  check(
    'schema-validation-passed',
    schemaValidation.schemaVersion === 'schema-validation-report/v1' &&
      schemaValidation.summary.failedCount === 0 &&
      schemaValidation.summary.errorCount === 0 &&
      schemaValidation.assertions.allValidationsPassed === true,
    artifact('schema-validation-report.json'),
  ),
];

const failedCount = checks.filter(item => item.status === 'fail').length;
const result = {
  schemaVersion: 'validation-result/v1',
  id: `validation-result-${runId}`,
  runId,
  sourcePatchPlanId: sourcePlan.id,
  status: failedCount === 0 ? 'pass' : 'fail',
  checks,
  scoreDeltaPath: artifact('score-delta.md'),
};

await writeFile(path.join(repoRoot, outputPath), `${JSON.stringify(result, null, 2)}\n`);

if (failedCount > 0) {
  throw new Error(`post-apply validation result failed ${failedCount} checks; see ${outputPath}`);
}

console.log(`post apply validation result exported: ${outputPath}`);
