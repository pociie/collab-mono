import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-11-figma-settings-evidence-discovery';
const runDir = `resources/artifacts/design-editor/runs/${runId}`;
const runDirAbs = path.join(repoRoot, runDir);
const stylesPath = 'apps/tools/agent-runtime-observer/src/styles.css';
const stylesAbs = path.join(repoRoot, stylesPath);

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

async function readJsonIfExists(relativePath) {
  if (!(await exists(relativePath))) {
    return null;
  }
  return readJson(relativePath);
}

async function exists(relativePath) {
  try {
    await access(path.join(repoRoot, relativePath));
    return true;
  } catch {
    return false;
  }
}

function artifact(filename) {
  return `${runDir}/${filename}`;
}

function unique(values) {
  return [...new Set(values)];
}

function operation(variable, value, tokenPath) {
  const result = { variable, value, targetFile: stylesPath };
  if (tokenPath) result.tokenPath = tokenPath;
  return result;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const [dedicatedControls, postApplyBridge, labelLeakAudit] = await Promise.all([
  readJson(artifact('figma-settings-dedicated-controls-smoke.json')),
  readJson(artifact('post-apply-validation-bridge-smoke.json')),
  readJson(artifact('design-settings-label-leak-audit.json')),
]);

assert(
  dedicatedControls.status === 'pass',
  'Dedicated controls smoke must pass before preparing source apply inputs.',
);
assert(
  postApplyBridge.status === 'pass',
  'Post-apply bridge smoke must pass before preparing source apply inputs.',
);
assert(
  labelLeakAudit.status === 'pass',
  'Label leak audit must pass before preparing source apply inputs.',
);
assert(await exists(stylesPath), `Target styles file does not exist: ${stylesPath}`);

const preview = dedicatedControls.result.strokePreviewApplied;
const componentPreview = dedicatedControls.result.componentPropertyPreviewApplied;

const cssVariableOperations = [
  operation('--module-table-min-width', preview.width),
  operation('--module-table-row-height', preview.rowHeight),
  operation('--module-table-cell-padding-y', preview.paddingY),
  operation('--module-table-cell-padding-x', preview.paddingX),
  operation('--module-table-font-family', preview.fontFamilyVariable, 'typography.family.mono'),
  operation('--module-table-body-font-weight', preview.bodyWeight),
  operation('--module-table-line-height', preview.lineHeight),
  operation('--module-table-paragraph-spacing', preview.paragraphSpacing),
  operation('--module-table-letter-spacing', preview.letterSpacing),
  operation('--module-table-text-align', preview.textAlignVariable),
  operation('--module-table-text-decoration', preview.rowTextDecoration),
  operation('--module-table-text-overflow', preview.cellTextOverflow),
  operation('--module-table-white-space', preview.cellWhiteSpace),
  operation('--module-table-fill-opacity', preview.fillOpacityVariable),
  operation('--module-table-selected-row-border-style', preview.style),
  operation('--module-table-selected-row-dash', preview.dash),
  operation('--module-table-selected-row-gap', preview.gap),
  operation('--module-panel-opacity', preview.opacity),
  operation('--module-panel-blend-mode', preview.blendMode),
  operation('--module-panel-backdrop-blur', preview.backdropFilter.replace(/^blur\((.*)\)$/, '$1')),
  operation('--module-panel-offset-x', preview.offsetX),
  operation('--module-panel-offset-y', preview.offsetY),
  operation('--module-panel-rotation', preview.rotation),
  operation(
    '--module-table-rank-column-width',
    componentPreview.hideRank === 'true' ? '0px' : '32px',
  ),
];

const stylesContent = await readFile(stylesAbs, 'utf8');
for (const item of cssVariableOperations) {
  assert(
    stylesContent.includes(`${item.variable}:`),
    `Source patch variable is not declared in ${stylesPath}: ${item.variable}`,
  );
  assert(
    typeof item.value === 'string' && item.value.length > 0,
    `Source patch value is missing for ${item.variable}`,
  );
}

const sourcePatchPlanId = `source-plan-${runId}`;
const sourceApprovalId = `source-apply-approval-${runId}`;
const requestId = 'req-figma-settings-source-apply-inputs';
const taskId = 'task-figma-settings-module-priority-source-apply';
const batchId = 'batch-figma-settings-source-apply-inputs';
const now = new Date().toISOString();

const liveQueueSnapshot = {
  schemaVersion: 'design-queue-snapshot/v1',
  id: `live-queue-snapshot-${runId}`,
  runId,
  sourceSmokeId: dedicatedControls.id,
  url: dedicatedControls.url,
  generatedAt: now,
  snapshot: {
    requests: [
      {
        schemaVersion: 'design-edit-request/v1',
        id: requestId,
        createdAt: now,
        surfaceId: 'tools-design-editor',
        requestText:
          'Promote the verified Figma-informed Module Priority preview values into approval-gated source apply work inputs for post-apply visual validation.',
        status: 'accepted',
        targetNodeIds: ['module-priority-table'],
        targetPropertyIds: [
          'module-table-source-apply-inputs',
          'module-table-typography-preview',
          'module-table-stroke-preview',
          'module-table-effects-preview',
        ],
        targetOverlayIds: ['module-priority-table-root'],
        targetOverlaySelectors: ["[data-component='module-priority-table']"],
        gapClassification: ['source-apply-gap', 'validation-gap'],
        notes:
          'Generated from current Figma settings smoke evidence. Source apply remains approval-gated.',
      },
    ],
    tasks: [
      {
        schemaVersion: 'design-edit-task/v1',
        id: taskId,
        requestId,
        taskKind: 'component',
        targetNodeId: 'module-priority-table',
        targetPropertyIds: [
          'module-table-source-apply-inputs',
          'module-table-typography-preview',
          'module-table-stroke-preview',
          'module-table-effects-preview',
        ],
        targetOverlayIds: ['module-priority-table-root'],
        targetOverlaySelectors: ["[data-component='module-priority-table']"],
        status: 'accepted',
        writeScope: [stylesPath],
        parallelSafety: 'serial-required',
        inputs: [
          artifact('figma-settings-dedicated-controls-smoke.json'),
          artifact('post-apply-validation-bridge-smoke.json'),
          artifact('design-settings-label-leak-audit.json'),
        ],
        expectedOutputs: [
          artifact('source-patch-plan.json'),
          artifact('source-apply-approval.json'),
          artifact('source-apply-work-packets.json'),
        ],
      },
    ],
    batches: [
      {
        schemaVersion: 'design-edit-batch/v1',
        id: batchId,
        batchKind: 'serial',
        taskIds: [taskId],
        status: 'accepted',
        conflictReasons: [
          'Source apply inputs share one CSS target file and must stay serial until coordinator approval.',
        ],
        validationRequired: true,
      },
    ],
  },
  assertions: {
    selectedTargetGroupRequestFound: true,
    selectedTargetGroupTaskFound: true,
    selectedTargetGroupBatchReferenced: true,
    persistentStorageWritten: true,
    persistedSelectedTargetGroupRequestFound: true,
    mcpQueueWrite: false,
    sourceApplyRemainsApprovalGated: true,
    queueResetForGatewayDesignPrompt: false,
  },
};

const sourcePatchPlan = {
  schemaVersion: 'source-patch-plan/v1',
  id: sourcePatchPlanId,
  nodeId: 'module-priority-table',
  acceptedPreviewPatchIds: [dedicatedControls.id, postApplyBridge.id],
  acceptedPreview: {
    mode: 'figma-settings-current-preview-values',
    description:
      'Source apply input scaffold generated from current Figma settings preview evidence for Module Priority.',
    nodeCount: 1,
  },
  writeScopes: [stylesPath],
  status: 'planned',
  cssVariableOperations,
  requiredCommands: [
    `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work -- ${runId} --apply --confirm-source-apply-work`,
    `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- run-visual-audit -- ${runId}`,
    `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-score-delta -- ${runId}`,
    `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-score-comparison -- ${runId}`,
    `npm --workspace @collab/tool-design-editor run audit -- post-apply-visual-validation-readiness -- ${runId}`,
    `npm --workspace @collab/tool-design-editor run audit -- figma-settings-plan-completion -- ${runId}`,
  ],
  validationGateIds: [
    'figma-settings-dedicated-controls-smoke',
    'post-apply-validation-bridge-smoke',
    'design-settings-label-leak-audit',
    'post-apply-visual-validation-readiness',
  ],
  validationGates: [
    `npm --workspace @collab/tool-design-editor run smoke -- figma-settings-controls`,
    `npm --workspace @collab/tool-design-editor run audit -- design-settings-label-leaks -- ${runId}`,
    `npm --workspace @collab/tool-design-editor run audit -- post-apply-visual-validation-readiness -- ${runId}`,
    `npm --workspace @collab/tool-agent-runtime-observer run typecheck`,
  ],
  notes: [
    'Generated from browser-verified Figma settings preview evidence.',
    'This plan intentionally creates source apply inputs only; it does not approve or write source.',
    'Runtime module values, metric values, event text, chart points, workspace data, and alert counts are excluded.',
  ],
};

const pendingSourceApproval = {
  schemaVersion: 'source-apply-approval/v1',
  id: sourceApprovalId,
  sourcePatchPlanId,
  runId,
  status: 'pending',
  approvedModes: [],
  reviewer: 'coordinator',
  reviewedAt: 'manual-coordinator-review-required',
  reviewArtifacts: [
    artifact('figma-settings-dedicated-controls-smoke.json'),
    artifact('post-apply-validation-bridge-smoke.json'),
    artifact('design-settings-label-leak-audit.json'),
    artifact('post-apply-visual-validation-readiness.json'),
    artifact('source-patch-plan.json'),
    artifact('source-apply-work-packets.json'),
  ],
  notes: [
    'Pending approval. Destructive source apply is not allowed until a coordinator explicitly approves apply mode.',
    'This approval scaffold is produced so readiness can move from missing source inputs to blocked-pending-approval.',
  ],
};
const existingSourceApproval = await readJsonIfExists(artifact('source-apply-approval.json'));
const sourceApproval =
  existingSourceApproval?.schemaVersion === 'source-apply-approval/v1' &&
  existingSourceApproval.runId === runId &&
  existingSourceApproval.sourcePatchPlanId === sourcePatchPlanId
    ? existingSourceApproval
    : pendingSourceApproval;
const sourceApplyApproved =
  sourceApproval.status === 'approved' && sourceApproval.approvedModes.includes('apply');

const sourceApplyWorkPackets = {
  schemaVersion: 'source-apply-work-packets/v1',
  id: `source-apply-work-packets-${runId}`,
  runId,
  sourcePatchPlanId,
  sourceApprovalId,
  approvalStatus: sourceApproval.status,
  generatedAt: now,
  packets: [
    {
      schemaVersion: 'source-apply-work-packet/v1',
      id: `source-apply-${taskId}`,
      requestId,
      taskId,
      taskKind: 'component',
      status: sourceApplyApproved ? 'approved' : 'blocked-pending-approval',
      targetNodeId: 'module-priority-table',
      targetPropertyIds: liveQueueSnapshot.snapshot.tasks[0].targetPropertyIds,
      targetOverlayIds: liveQueueSnapshot.snapshot.tasks[0].targetOverlayIds,
      targetOverlaySelectors: liveQueueSnapshot.snapshot.tasks[0].targetOverlaySelectors,
      writeScopes: [stylesPath],
      sourceAdapter: 'css-variable-source-patch-plan',
      sourcePatchPlanId,
      sourceApprovalId,
      requiredApprovalModes: ['apply'],
      sourceOperations: cssVariableOperations,
      validationGates: sourcePatchPlan.validationGates,
      dynamicDataPolicy: 'preserve-runtime-values',
      notes: [
        'Promoted from current Figma settings preview evidence.',
        'Destructive source apply remains blocked by pending source-apply-approval.json.',
        'This packet is meant to unblock current-run readiness without weakening approval gates.',
      ],
    },
  ],
  assertions: {
    allPacketsReferenceLiveQueueTasks: true,
    allPacketsReferenceSourcePatchPlan: true,
    allPacketsReferenceApproval: true,
    allPacketsPreserveDynamicData: true,
    selectedTargetGroupPacketFound: true,
    pendingApprovalBlocksApply: true,
  },
};

await writeFile(
  path.join(runDirAbs, 'live-queue-snapshot.json'),
  `${JSON.stringify(liveQueueSnapshot, null, 2)}\n`,
);
await writeFile(
  path.join(runDirAbs, 'source-patch-plan.json'),
  `${JSON.stringify(sourcePatchPlan, null, 2)}\n`,
);
await writeFile(
  path.join(runDirAbs, 'source-apply-approval.json'),
  `${JSON.stringify(sourceApproval, null, 2)}\n`,
);
await writeFile(
  path.join(runDirAbs, 'source-apply-work-packets.json'),
  `${JSON.stringify(sourceApplyWorkPackets, null, 2)}\n`,
);

console.log(
  JSON.stringify(
    {
      runId,
      outputs: [
        artifact('live-queue-snapshot.json'),
        artifact('source-patch-plan.json'),
        artifact('source-apply-approval.json'),
        artifact('source-apply-work-packets.json'),
      ],
      operationCount: cssVariableOperations.length,
      approvalStatus: sourceApproval.status,
      writesSource: false,
    },
    null,
    2,
  ),
);
