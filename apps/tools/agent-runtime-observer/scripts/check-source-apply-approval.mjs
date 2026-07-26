import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

const sourcePlan = await readJson('source-patch-plan.json');
const applyReport = await readJson('source-apply-report.json');
const revertReport = await readJson('source-revert-report.json');
const approval = await readJson('source-apply-approval.json');

assert(
  sourcePlan.schemaVersion === 'source-patch-plan/v1',
  'Source patch plan must use source-patch-plan/v1.',
);
assert(
  applyReport.schemaVersion === 'source-apply-report/v1',
  'Source apply report must use source-apply-report/v1.',
);
assert(
  revertReport.schemaVersion === 'source-apply-report/v1',
  'Source revert report must use source-apply-report/v1.',
);
assert(
  approval.schemaVersion === 'source-apply-approval/v1',
  'Source approval must use source-apply-approval/v1.',
);
assert(
  approval.sourcePatchPlanId === sourcePlan.id,
  'Approval must reference the source patch plan.',
);
assert(
  applyReport.sourcePatchPlanId === sourcePlan.id,
  'Apply report must reference the source patch plan.',
);
assert(
  revertReport.sourcePatchPlanId === sourcePlan.id,
  'Revert report must reference the source patch plan.',
);
assert(approval.runId === runId, 'Approval must reference the run id.');

const destructiveApplyAllowed =
  approval.status === 'approved' && approval.approvedModes.includes('apply');
const destructiveRevertAllowed =
  approval.status === 'approved' && approval.approvedModes.includes('revert');

const summary = {
  runId,
  approvalStatus: approval.status,
  destructiveApplyAllowed,
  destructiveRevertAllowed,
  reviewArtifacts: approval.reviewArtifacts,
};

console.log(JSON.stringify(summary, null, 2));
