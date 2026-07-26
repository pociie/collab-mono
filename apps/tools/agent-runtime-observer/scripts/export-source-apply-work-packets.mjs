import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

const propertyVariableMap = {
  'module-table-density': [
    '--module-table-row-height',
    '--module-table-header-font-size',
    '--module-table-body-font-size',
  ],
  'module-table-min-width': ['--module-table-min-width'],
  'module-table-cell-padding': ['--module-table-cell-padding-x'],
  'module-table-selected-row-tone': [
    '--module-table-selected-row-bg',
    '--module-table-selected-row-hover-bg',
    '--module-table-selected-row-border-color',
  ],
  'correlation-chart-grid-opacity': ['--correlation-chart-grid-opacity'],
  'correlation-chart-point-scale': ['--correlation-chart-point-scale'],
  'correlation-chart-tooltip-density': [
    '--correlation-chart-tooltip-text-size',
    '--correlation-chart-tooltip-title-size',
  ],
  'correlation-insight-card-density': [
    '--correlation-insight-card-padding-y',
    '--correlation-insight-card-padding-x',
  ],
  'selected-detail-tab-rhythm': [
    '--selected-detail-tab-gap',
    '--selected-detail-tab-padding-bottom',
  ],
  'selected-detail-fact-density': [
    '--selected-detail-fact-row-padding-y',
    '--selected-detail-fact-label-width',
    '--selected-detail-decision-gap',
  ],
  'selected-detail-issue-density': [
    '--selected-detail-issue-row-padding-y',
    '--selected-detail-issue-gap',
    '--selected-detail-issue-dot-size',
  ],
  'evidence-timeline-row-density': [
    '--evidence-row-min-height',
    '--evidence-row-padding-y',
    '--evidence-row-padding-x',
    '--evidence-row-gap',
  ],
  'evidence-timeline-marker-size': ['--evidence-row-marker-size'],
  'evidence-timeline-source-width': ['--evidence-row-source-width'],
  'evidence-timeline-summary-rhythm': [
    '--evidence-summary-margin-top',
    '--evidence-summary-line-height',
  ],
  'runtime-card-density': [
    '--runtime-card-height',
    '--runtime-card-padding-y',
    '--runtime-card-padding-x',
    '--runtime-card-gap',
  ],
  'runtime-card-value-scale': ['--runtime-card-value-font-size', '--runtime-card-value-margin-top'],
  'runtime-sparkline-style': [
    '--runtime-sparkline-height',
    '--runtime-sparkline-opacity',
    '--runtime-sparkline-stroke-width',
  ],
  'status-strip-density': [
    '--status-strip-min-height',
    '--status-strip-item-padding-y',
    '--status-strip-item-padding-x',
    '--status-strip-item-gap',
    '--status-strip-value-font-size',
  ],
  'status-strip-item-min-width': ['--status-strip-item-min-width'],
  'status-progress-style': ['--status-progress-track-height', '--status-progress-track-radius'],
  'status-alert-chip-density': [
    '--status-alert-chip-gap',
    '--status-alert-chip-icon-size',
    '--status-alert-chip-font-size',
    '--status-alert-chip-group-gap',
  ],
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function unique(values) {
  return [...new Set(values)];
}

function operationsForProperties(sourcePlan, propertyIds) {
  const variables = new Set(
    propertyIds.flatMap(propertyId => propertyVariableMap[propertyId] || []),
  );
  return sourcePlan.cssVariableOperations.filter(operation => variables.has(operation.variable));
}

const [liveQueueSnapshot, sourcePlan, sourceApproval] = await Promise.all([
  readJson('live-queue-snapshot.json'),
  readJson('source-patch-plan.json'),
  readJson('source-apply-approval.json'),
]);

assert(
  liveQueueSnapshot.schemaVersion === 'design-queue-snapshot/v1',
  'live-queue-snapshot.json must use design-queue-snapshot/v1.',
);
assert(
  sourcePlan.schemaVersion === 'source-patch-plan/v1',
  'source-patch-plan.json must use source-patch-plan/v1.',
);
assert(
  sourceApproval.schemaVersion === 'source-apply-approval/v1',
  'source-apply-approval.json must use source-apply-approval/v1.',
);
assert(
  sourceApproval.sourcePatchPlanId === sourcePlan.id,
  'Source approval must reference the source patch plan.',
);
assert(sourceApproval.runId === runId, 'Source approval must reference the current run id.');

const liveQueueTaskIds = new Set(liveQueueSnapshot.snapshot.tasks.map(task => task.id));
const packets = liveQueueSnapshot.snapshot.tasks.map(task => {
  const sourceOperations = operationsForProperties(sourcePlan, task.targetPropertyIds);
  const hasSourceOperations = sourceOperations.length > 0;
  const approvedForApply =
    sourceApproval.status === 'approved' && sourceApproval.approvedModes.includes('apply');
  const status = !hasSourceOperations
    ? 'blocked-no-source-operations'
    : approvedForApply
      ? 'approved'
      : 'blocked-pending-approval';

  return {
    schemaVersion: 'source-apply-work-packet/v1',
    id: `source-apply-${task.id}`,
    requestId: task.requestId,
    taskId: task.id,
    taskKind: task.taskKind,
    status,
    targetNodeId: task.targetNodeId,
    targetPropertyIds: task.targetPropertyIds,
    targetOverlayIds: task.targetOverlayIds,
    targetOverlaySelectors: task.targetOverlaySelectors,
    writeScopes: unique(task.writeScope),
    sourceAdapter: 'css-variable-source-patch-plan',
    sourcePatchPlanId: sourcePlan.id,
    sourceApprovalId: sourceApproval.id,
    requiredApprovalModes: ['apply'],
    sourceOperations,
    validationGates: sourcePlan.validationGates,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes: [
      task.targetOverlayIds.length > 0
        ? 'Promoted from a selected overlay target group request.'
        : 'Promoted from a selected component queue request.',
      'This packet is reviewable but destructive source apply remains gated by source-apply-approval.json.',
      'Runtime data, metric values, event text, chart points, workspace data, and alert counts are excluded.',
    ],
  };
});

const selectedTargetGroupPacketFound = packets.some(packet => packet.targetOverlayIds.length > 0);
const pendingApprovalBlocksApply =
  sourceApproval.status !== 'approved'
    ? packets.every(
        packet =>
          packet.status === 'blocked-pending-approval' ||
          packet.status === 'blocked-no-source-operations',
      )
    : true;

const packetBundle = {
  schemaVersion: 'source-apply-work-packets/v1',
  id: 'source-apply-work-packets-initial-preview-scaffold',
  runId,
  sourcePatchPlanId: sourcePlan.id,
  sourceApprovalId: sourceApproval.id,
  approvalStatus: sourceApproval.status,
  generatedAt: new Date().toISOString(),
  packets,
  assertions: {
    allPacketsReferenceLiveQueueTasks: packets.every(packet => liveQueueTaskIds.has(packet.taskId)),
    allPacketsReferenceSourcePatchPlan: packets.every(
      packet => packet.sourcePatchPlanId === sourcePlan.id,
    ),
    allPacketsReferenceApproval: packets.every(
      packet => packet.sourceApprovalId === sourceApproval.id,
    ),
    allPacketsPreserveDynamicData: packets.every(
      packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
    ),
    selectedTargetGroupPacketFound,
    pendingApprovalBlocksApply,
  },
};

assert(
  packetBundle.assertions.allPacketsReferenceLiveQueueTasks,
  'Every source apply work packet must reference a live queue task.',
);
assert(
  packetBundle.assertions.allPacketsReferenceSourcePatchPlan,
  'Every source apply work packet must reference the source patch plan.',
);
assert(
  packetBundle.assertions.allPacketsReferenceApproval,
  'Every source apply work packet must reference source approval.',
);
assert(
  packetBundle.assertions.allPacketsPreserveDynamicData,
  'Every source apply work packet must preserve dynamic data.',
);
assert(
  packetBundle.assertions.selectedTargetGroupPacketFound,
  'At least one source apply work packet must promote the selected target group request.',
);
assert(
  packetBundle.assertions.pendingApprovalBlocksApply,
  'Pending approval must block source apply work packets.',
);

const outputPath = path.join(runDir, 'source-apply-work-packets.json');
await writeFile(outputPath, `${JSON.stringify(packetBundle, null, 2)}\n`);

console.log(`source apply work packets exported: ${path.relative(repoRoot, outputPath)}`);
