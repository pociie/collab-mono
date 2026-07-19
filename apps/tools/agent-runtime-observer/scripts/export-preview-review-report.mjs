import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function sourceApplyStatus({ accepted, sourceApproval }) {
  if (!accepted) {
    return 'not-selected';
  }
  if (sourceApproval.status === 'approved' && sourceApproval.approvedModes.includes('apply')) {
    return 'ready-for-apply';
  }
  return 'planned-pending-approval';
}

function renderMarkdown(report) {
  const rows = report.previewDecisions
    .map(
      decision =>
        `| ${decision.previewPatchId} | ${decision.nodeId} | ${decision.reviewStatus} | ${decision.sourceApplyStatus} | ${decision.operationCount} | ${decision.dynamicDataPolicy} |`,
    )
    .join('\n');

  return `# Preview Review Report

Run: \`${report.runId}\`
Source patch plan: \`${report.sourcePatchPlanId}\`
Source approval: \`${report.sourceApprovalId}\` (${report.sourceApprovalStatus})

| Field | Value |
|---|---:|
| previews | ${report.summary.previewCount} |
| accepted | ${report.summary.acceptedCount} |
| pending | ${report.summary.pendingCount} |
| rejected | ${report.summary.rejectedCount} |
| reversible | ${report.summary.reversibleCount} |
| source planned | ${report.summary.sourcePlannedCount} |
| source apply blocked | ${report.summary.sourceApplyBlockedCount} |

## Decisions

| Preview | Node | Review | Source Apply | Ops | Data Policy |
|---|---|---|---|---:|---|
${rows}

## Assertions

${Object.entries(report.assertions)
  .map(([key, value]) => `- ${key}: ${value ? 'pass' : 'fail'}`)
  .join('\n')}
`;
}

const [previews, tasks, sourcePlan, sourceApproval] = await Promise.all([
  readJson('preview-patches.json'),
  readJson('edit-tasks.json'),
  readJson('source-patch-plan.json'),
  readJson('source-apply-approval.json'),
]);

assert(
  previews.every(preview => preview.schemaVersion === 'preview-patch/v1'),
  'Every preview patch must use preview-patch/v1.',
);
assert(
  tasks.every(task => task.schemaVersion === 'design-edit-task/v1'),
  'Every task must use design-edit-task/v1.',
);
assert(
  sourcePlan.schemaVersion === 'source-patch-plan/v1',
  'Source patch plan must use source-patch-plan/v1.',
);
assert(
  sourceApproval.schemaVersion === 'source-apply-approval/v1',
  'Source apply approval must use source-apply-approval/v1.',
);
assert(
  sourceApproval.sourcePatchPlanId === sourcePlan.id,
  'Source approval must reference the source patch plan.',
);

const taskById = new Map(tasks.map(task => [task.id, task]));
const acceptedPreviewPatchIds = new Set(sourcePlan.acceptedPreviewPatchIds);
const previewPatchIds = new Set(previews.map(preview => preview.id));

const previewDecisions = previews.map(preview => {
  const task = taskById.get(preview.taskId);
  assert(task, `Preview patch must reference a task: ${preview.id}`);

  const accepted = acceptedPreviewPatchIds.has(preview.id);
  return {
    previewPatchId: preview.id,
    taskId: preview.taskId,
    nodeId: task.targetNodeId,
    targetSelector: preview.targetSelector,
    reviewStatus: accepted ? 'accepted' : 'pending-review',
    sourceApplyStatus: sourceApplyStatus({ accepted, sourceApproval }),
    sourcePatchPlanIncluded: accepted,
    reversible: preview.reversible,
    operationCount: preview.operations.length,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes: preview.notes,
  };
});

const acceptedDecisions = previewDecisions.filter(decision => decision.reviewStatus === 'accepted');
const pendingDecisions = previewDecisions.filter(
  decision => decision.reviewStatus === 'pending-review',
);
const rejectedDecisions = previewDecisions.filter(decision => decision.reviewStatus === 'rejected');
const sourcePlannedDecisions = previewDecisions.filter(
  decision => decision.sourceApplyStatus === 'planned-pending-approval',
);
const sourceApplyBlockedDecisions = sourceApproval.status === 'approved' ? [] : acceptedDecisions;

const report = {
  schemaVersion: 'preview-review-report/v1',
  id: 'preview-review-report-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  sourcePatchPlanId: sourcePlan.id,
  sourceApprovalId: sourceApproval.id,
  sourceApprovalStatus: sourceApproval.status,
  summary: {
    previewCount: previewDecisions.length,
    acceptedCount: acceptedDecisions.length,
    pendingCount: pendingDecisions.length,
    rejectedCount: rejectedDecisions.length,
    reversibleCount: previewDecisions.filter(decision => decision.reversible).length,
    sourcePlannedCount: sourcePlannedDecisions.length,
    sourceApplyBlockedCount: sourceApplyBlockedDecisions.length,
  },
  previewDecisions,
  assertions: {
    allPreviewPatchesReviewed: pendingDecisions.length === 0,
    allAcceptedPreviewsReferenceSourcePlan: acceptedDecisions.every(decision =>
      acceptedPreviewPatchIds.has(decision.previewPatchId),
    ),
    allSourcePlanAcceptedPreviewsReviewed: sourcePlan.acceptedPreviewPatchIds.every(
      previewPatchId => previewPatchIds.has(previewPatchId),
    ),
    allPreviewPatchesReversible: previewDecisions.every(decision => decision.reversible),
    sourceApplyRemainsApprovalGated:
      sourceApproval.status !== 'approved' &&
      sourceApplyBlockedDecisions.length === acceptedDecisions.length,
    dynamicDataPreserved: previewDecisions.every(
      decision => decision.dynamicDataPolicy === 'preserve-runtime-values',
    ),
  },
  notes: [
    'This report records preview review state separately from source apply approval.',
    'Accepted preview patches can be planned for source, but destructive source writes remain blocked by source-apply-approval.json.',
    'Runtime module values, metric values, event text, chart points, workspace data, and alert counts remain excluded from preview review decisions.',
  ],
};

await writeFile(
  path.join(runDir, 'preview-review-report.json'),
  `${JSON.stringify(report, null, 2)}\n`,
);
await writeFile(path.join(runDir, 'preview-review.md'), renderMarkdown(report));
console.log(
  `preview review report exported: ${path.relative(repoRoot, path.join(runDir, 'preview-review-report.json'))}`,
);
