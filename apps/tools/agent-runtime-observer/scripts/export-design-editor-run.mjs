import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

const files = {
  requests: 'edit-requests.json',
  editableModel: 'editable-design-model.json',
  tasks: 'edit-tasks.json',
  batches: 'batches.json',
  previews: 'preview-patches.json',
  previewReview: 'preview-review-report.json',
  sourcePlan: 'source-patch-plan.json',
  sourceApproval: 'source-apply-approval.json',
  sourceApplyReport: 'source-apply-report.json',
  sourceRevertReport: 'source-revert-report.json',
  sourceApplyGuardReport: 'source-apply-guard-report.json',
  sourceApprovalReadinessReport: 'source-approval-readiness-report.json',
  sourceApprovalDecisionPacket: 'source-approval-decision-packet.json',
  sourceApprovalUpdateProposal: 'source-approval-update-proposal.json',
  sourceApprovalUpdateApplyReport: 'source-approval-update-apply-report.json',
  sourceApplyWorkPackets: 'source-apply-work-packets.json',
  sourceApplyWorkReport: 'source-apply-work-report.json',
  sourceApplyWorkRevertReport: 'source-apply-work-revert-report.json',
  designDispatchIntegration: 'design-dispatch-integration.json',
  designDispatchExecutionReport: 'design-dispatch-execution-report.json',
  visualLoopMigrationAudit: 'visual-loop-migration-audit.json',
  componentContractPromotionAudit: 'component-contract-promotion-audit.json',
  responsibilityExtensionReport: 'responsibility-extension-report.json',
  lifecycleSupportReport: 'lifecycle-support-report.json',
  visualAuditRun: 'visual-audit-run.json',
  scoreDeltaSummary: 'score-delta-summary.json',
  scoreDeltaBaseline: 'score-delta-baseline.json',
  scoreDeltaComparison: 'score-delta-comparison.json',
  designOverlaySmoke: 'design-editor-overlay-smoke.json',
  liveQueueSnapshot: 'live-queue-snapshot.json',
  livePreviewReviewSnapshot: 'live-preview-review-snapshot.json',
  validation: 'validation-result.json',
};

async function readJson(filename) {
  const filePath = path.join(runDir, filename);
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readOptionalJson(filename) {
  try {
    return await readJson(filename);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function unique(values) {
  return [...new Set(values)];
}

const requests = await readJson(files.requests);
const editableModel = await readJson(files.editableModel);
const tasks = await readJson(files.tasks);
const batches = await readJson(files.batches);
const previews = await readJson(files.previews);
const previewReview = await readJson(files.previewReview);
const sourcePlan = await readJson(files.sourcePlan);
const sourceApproval = await readJson(files.sourceApproval);
const sourceApplyReport = await readJson(files.sourceApplyReport);
const sourceRevertReport = await readOptionalJson(files.sourceRevertReport);
const sourceApplyGuardReport = await readJson(files.sourceApplyGuardReport);
const sourceApprovalReadinessReport = await readJson(files.sourceApprovalReadinessReport);
const sourceApprovalDecisionPacket = await readJson(files.sourceApprovalDecisionPacket);
const sourceApprovalUpdateProposal = await readJson(files.sourceApprovalUpdateProposal);
const sourceApprovalUpdateApplyReport = await readJson(files.sourceApprovalUpdateApplyReport);
const sourceApplyWorkPackets = await readJson(files.sourceApplyWorkPackets);
const sourceApplyWorkReport = await readJson(files.sourceApplyWorkReport);
const sourceApplyWorkRevertReport = await readJson(files.sourceApplyWorkRevertReport);
const designDispatchIntegration = await readJson(files.designDispatchIntegration);
const designDispatchExecutionReport = await readJson(files.designDispatchExecutionReport);
const visualLoopMigrationAudit = await readJson(files.visualLoopMigrationAudit);
const componentContractPromotionAudit = await readJson(files.componentContractPromotionAudit);
const responsibilityExtensionReport = await readJson(files.responsibilityExtensionReport);
const lifecycleSupportReport = await readJson(files.lifecycleSupportReport);
const visualAuditRun = await readJson(files.visualAuditRun);
const scoreDeltaSummary = await readJson(files.scoreDeltaSummary);
const scoreDeltaBaseline = await readJson(files.scoreDeltaBaseline);
const scoreDeltaComparison = await readJson(files.scoreDeltaComparison);
const designOverlaySmoke = await readOptionalJson(files.designOverlaySmoke);
const liveQueueSnapshot = await readOptionalJson(files.liveQueueSnapshot);
const livePreviewReviewSnapshot = await readOptionalJson(files.livePreviewReviewSnapshot);
const validation = await readJson(files.validation);

const requestIds = new Set(requests.map(request => request.id));
const taskIds = new Set(tasks.map(task => task.id));
const previewTaskIds = new Set(previews.map(preview => preview.taskId));
const previewPatchIds = new Set(previews.map(preview => preview.id));
const previewReviewPatchIds = new Set(
  previewReview.previewDecisions.map(decision => decision.previewPatchId),
);
const batchTaskIds = new Set(batches.flatMap(batch => batch.taskIds));
const requestedNodeIds = unique(requests.flatMap(request => request.targetNodeIds));
const taskNodeIds = unique(tasks.map(task => task.targetNodeId));
const liveQueueRequestIds = new Set(
  liveQueueSnapshot?.snapshot.requests.map(request => request.id) || [],
);
const liveQueueTaskIds = new Set(liveQueueSnapshot?.snapshot.tasks.map(task => task.id) || []);
const liveQueueBatchTaskIds = new Set(
  liveQueueSnapshot?.snapshot.batches.flatMap(batch => batch.taskIds) || [],
);
const liveQueueTargetGroupRequests =
  liveQueueSnapshot?.snapshot.requests.filter(request => request.targetOverlayIds.length > 0) || [];
const liveQueueTargetGroupTasks =
  liveQueueSnapshot?.snapshot.tasks.filter(task => task.targetOverlayIds.length > 0) || [];
const sourceApplyWorkPacketIds = new Set(sourceApplyWorkPackets.packets.map(packet => packet.id));
const sourceApplyWorkPacketTaskIds = new Set(
  sourceApplyWorkPackets.packets.map(packet => packet.taskId),
);

assert(
  requests.every(request => request.schemaVersion === 'design-edit-request/v1'),
  'Every request must use design-edit-request/v1.',
);
assert(
  editableModel.schemaVersion === 'editable-design-model/v1',
  'Editable model export must use editable-design-model/v1.',
);
assert(
  tasks.every(task => task.schemaVersion === 'design-edit-task/v1'),
  'Every task must use design-edit-task/v1.',
);
assert(
  batches.every(batch => batch.schemaVersion === 'design-edit-batch/v1'),
  'Every batch must use design-edit-batch/v1.',
);
assert(
  previews.every(preview => preview.schemaVersion === 'preview-patch/v1'),
  'Every preview patch must use preview-patch/v1.',
);
assert(
  previewReview.schemaVersion === 'preview-review-report/v1',
  'Preview review report must use preview-review-report/v1.',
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
  sourceApplyReport.schemaVersion === 'source-apply-report/v1',
  'Source apply report must use source-apply-report/v1.',
);
if (sourceRevertReport) {
  assert(
    sourceRevertReport.schemaVersion === 'source-apply-report/v1',
    'Source revert report must use source-apply-report/v1.',
  );
}
assert(
  sourceApplyGuardReport.schemaVersion === 'source-apply-guard-report/v1',
  'Source apply guard report must use source-apply-guard-report/v1.',
);
assert(
  sourceApprovalReadinessReport.schemaVersion === 'source-approval-readiness-report/v1',
  'Source approval readiness report must use source-approval-readiness-report/v1.',
);
assert(
  sourceApprovalDecisionPacket.schemaVersion === 'source-approval-decision-packet/v1',
  'Source approval decision packet must use source-approval-decision-packet/v1.',
);
assert(
  sourceApprovalUpdateProposal.schemaVersion === 'source-approval-update-proposal/v1',
  'Source approval update proposal must use source-approval-update-proposal/v1.',
);
assert(
  sourceApprovalUpdateApplyReport.schemaVersion === 'source-approval-update-apply-report/v1',
  'Source approval update apply report must use source-approval-update-apply-report/v1.',
);
assert(
  sourceApplyWorkPackets.schemaVersion === 'source-apply-work-packets/v1',
  'Source apply work packets must use source-apply-work-packets/v1.',
);
assert(
  sourceApplyWorkReport.schemaVersion === 'source-apply-work-report/v1',
  'Source apply work report must use source-apply-work-report/v1.',
);
assert(
  sourceApplyWorkRevertReport.schemaVersion === 'source-apply-work-report/v1',
  'Source apply work revert report must use source-apply-work-report/v1.',
);
assert(
  designDispatchIntegration.schemaVersion === 'design-dispatch-integration/v1',
  'Design dispatch integration must use design-dispatch-integration/v1.',
);
assert(
  designDispatchExecutionReport.schemaVersion === 'design-dispatch-execution-report/v1',
  'Design dispatch execution report must use design-dispatch-execution-report/v1.',
);
assert(
  visualLoopMigrationAudit.schemaVersion === 'visual-loop-migration-audit/v1',
  'Visual loop migration audit must use visual-loop-migration-audit/v1.',
);
assert(
  componentContractPromotionAudit.schemaVersion === 'component-contract-promotion-audit/v1',
  'Component contract promotion audit must use component-contract-promotion-audit/v1.',
);
assert(
  responsibilityExtensionReport.schemaVersion === 'responsibility-extension-report/v1',
  'Responsibility extension report must use responsibility-extension-report/v1.',
);
assert(
  lifecycleSupportReport.schemaVersion === 'lifecycle-support-report/v1',
  'Lifecycle support report must use lifecycle-support-report/v1.',
);
assert(
  visualAuditRun.schemaVersion === 'visual-audit-run/v1',
  'Visual audit run must use visual-audit-run/v1.',
);
assert(
  scoreDeltaSummary.schemaVersion === 'score-delta-summary/v1',
  'Score delta summary must use score-delta-summary/v1.',
);
assert(
  scoreDeltaBaseline.schemaVersion === 'score-delta-baseline/v1',
  'Score delta baseline must use score-delta-baseline/v1.',
);
assert(
  scoreDeltaComparison.schemaVersion === 'score-delta-comparison/v1',
  'Score delta comparison must use score-delta-comparison/v1.',
);
if (designOverlaySmoke) {
  assert(
    designOverlaySmoke.schemaVersion === 'design-editor-overlay-smoke/v1',
    'Design editor overlay smoke must use design-editor-overlay-smoke/v1.',
  );
}
if (liveQueueSnapshot) {
  assert(
    liveQueueSnapshot.schemaVersion === 'design-queue-snapshot/v1',
    'Live queue snapshot must use design-queue-snapshot/v1.',
  );
}
if (livePreviewReviewSnapshot) {
  assert(
    livePreviewReviewSnapshot.schemaVersion === 'live-preview-review-snapshot/v1',
    'Live preview review snapshot must use live-preview-review-snapshot/v1.',
  );
}
assert(
  validation.schemaVersion === 'validation-result/v1',
  'Validation result must use validation-result/v1.',
);
assert(
  editableModel.surfaceId === 'agent-runtime-observer',
  'Editable model export must reference agent-runtime-observer.',
);
assert(
  editableModel.nodes.length === tasks.length,
  'Editable model export must cover the current pilot task count.',
);
assert(
  editableModel.nodes.every(node => taskNodeIds.includes(node.id)),
  'Every editable model node must have a design edit task.',
);
assert(
  editableModel.nodes.every(node => node.subparts.length > 0 && node.slots.length > 0),
  'Every editable model node must include contract subparts and slots.',
);
assert(
  editableModel.nodes.every(node => node.editableProperties.length > 0),
  'Every editable model node must include editable properties.',
);
assert(
  editableModel.nodes.every(node => node.writeScopes.length > 0),
  'Every editable model node must include write scopes.',
);
assert(
  editableModel.nodes.every(node => node.validationGates.length > 0),
  'Every editable model node must include validation gates.',
);
assert(
  tasks.every(task => requestIds.has(task.requestId)),
  'Every task must reference an existing request.',
);
assert(
  [...batchTaskIds].every(taskId => taskIds.has(taskId)),
  'Every batch task id must reference an existing task.',
);
assert(
  [...previewTaskIds].every(taskId => taskIds.has(taskId)),
  'Every preview patch task id must reference an existing task.',
);
assert(previewReview.runId === runId, 'Preview review report must reference the current run id.');
assert(
  previewReview.sourcePatchPlanId === sourcePlan.id,
  'Preview review report must reference the source patch plan.',
);
assert(
  previewReview.sourceApprovalId === sourceApproval.id,
  'Preview review report must reference the source approval.',
);
assert(
  previewReview.sourceApprovalStatus === sourceApproval.status,
  'Preview review report must capture current source approval status.',
);
assert(
  [...previewPatchIds].every(previewPatchId => previewReviewPatchIds.has(previewPatchId)),
  'Preview review report must cover every preview patch.',
);
assert(
  sourcePlan.acceptedPreviewPatchIds.every(previewPatchId =>
    previewReviewPatchIds.has(previewPatchId),
  ),
  'Every source plan accepted preview must have a preview review decision.',
);
assert(
  previewReview.assertions.allAcceptedPreviewsReferenceSourcePlan,
  'Preview review report must prove accepted preview references.',
);
assert(
  previewReview.assertions.allSourcePlanAcceptedPreviewsReviewed,
  'Preview review report must prove source plan accepted previews are reviewed.',
);
assert(
  previewReview.assertions.allPreviewPatchesReversible,
  'Preview review report must prove preview reversibility.',
);
if (sourceApproval.status !== 'approved') {
  assert(
    previewReview.assertions.sourceApplyRemainsApprovalGated,
    'Preview review report must prove source apply remains approval gated before approval.',
  );
}
assert(
  previewReview.assertions.dynamicDataPreserved,
  'Preview review report must preserve dynamic data.',
);
assert(
  requestedNodeIds.every(nodeId => taskNodeIds.includes(nodeId)),
  'Every requested node must have a decomposed task.',
);
assert(
  sourcePlan.status === 'planned',
  'Source patch plan must remain planned until explicit source apply.',
);
assert(
  sourcePlan.cssVariableOperations.every(operation =>
    sourcePlan.writeScopes.includes(operation.targetFile),
  ),
  'Every source patch operation target file must be included in write scopes.',
);
assert(
  sourcePlan.acceptedPreviewPatchIds.every(previewPatchId => previewPatchIds.has(previewPatchId)),
  'Every accepted preview patch id must reference an existing preview patch.',
);
assert(
  sourceApproval.sourcePatchPlanId === sourcePlan.id,
  'Source apply approval must reference the exported source patch plan.',
);
assert(sourceApproval.runId === runId, 'Source apply approval must reference the current run id.');
assert(
  sourceApplyReport.sourcePatchPlanId === sourcePlan.id,
  'Source apply report must reference the exported source patch plan.',
);
assert(
  sourceApplyReport.totalOperations === sourcePlan.cssVariableOperations.length,
  'Source apply report must cover every source patch operation.',
);
if (sourceRevertReport) {
  assert(
    sourceRevertReport.sourcePatchPlanId === sourcePlan.id,
    'Source revert report must reference the exported source patch plan.',
  );
  assert(
    sourceRevertReport.totalOperations === sourcePlan.cssVariableOperations.length,
    'Source revert report must cover every source patch operation.',
  );
}
assert(
  sourceApplyGuardReport.runId === runId,
  'Source apply guard report must reference the current run id.',
);
assert(
  sourceApplyGuardReport.sourceApprovalId === sourceApproval.id,
  'Source apply guard report must reference the source approval packet.',
);
assert(
  sourceApplyGuardReport.sourcePatchPlanId === sourcePlan.id,
  'Source apply guard report must reference the source patch plan.',
);
assert(sourceApplyGuardReport.status === 'pass', 'Source apply guard report must pass.');
if (sourceApproval.status !== 'approved') {
  assert(
    sourceApplyGuardReport.attempts.every(
      attempt => attempt.blocked && attempt.matchedApprovalGuard,
    ),
    'Source apply guard report must prove apply and revert attempts were blocked by approval guard before approval.',
  );
}
assert(
  sourceApprovalReadinessReport.runId === runId,
  'Source approval readiness report must reference the current run id.',
);
assert(
  sourceApprovalReadinessReport.sourceApprovalId === sourceApproval.id,
  'Source approval readiness report must reference the source approval packet.',
);
assert(
  sourceApprovalReadinessReport.sourcePatchPlanId === sourcePlan.id,
  'Source approval readiness report must reference the source patch plan.',
);
assert(
  sourceApprovalReadinessReport.assertions.approvalReferencesSourcePatchPlan,
  'Source approval readiness report must prove approval references source patch plan.',
);
assert(
  sourceApprovalReadinessReport.assertions.reviewArtifactsExist,
  'Source approval readiness report must prove review artifacts exist.',
);
assert(
  sourceApprovalReadinessReport.assertions.dryRunApplyPassed,
  'Source approval readiness report must prove dry-run apply passed.',
);
assert(
  sourceApprovalReadinessReport.assertions.dryRunRevertPassed,
  'Source approval readiness report must prove dry-run revert passed.',
);
assert(
  sourceApprovalReadinessReport.assertions.destructiveWritesRemainGated,
  'Source approval readiness report must prove destructive writes remain gated.',
);
assert(
  sourceApprovalDecisionPacket.runId === runId,
  'Source approval decision packet must reference the current run id.',
);
assert(
  sourceApprovalDecisionPacket.sourceApprovalId === sourceApproval.id,
  'Source approval decision packet must reference the source approval packet.',
);
assert(
  sourceApprovalDecisionPacket.sourceApprovalReadinessReportId === sourceApprovalReadinessReport.id,
  'Source approval decision packet must reference the readiness report.',
);
assert(
  sourceApprovalDecisionPacket.sourcePatchPlanId === sourcePlan.id,
  'Source approval decision packet must reference the source patch plan.',
);
assert(
  sourceApprovalDecisionPacket.assertions.referencesReadinessReport,
  'Source approval decision packet must prove readiness reference.',
);
assert(
  sourceApprovalDecisionPacket.assertions.referencesApproval,
  'Source approval decision packet must prove approval reference.',
);
assert(
  sourceApprovalDecisionPacket.assertions.decisionPacketDoesNotMutateApproval,
  'Source approval decision packet must not mutate approval.',
);
assert(
  sourceApprovalDecisionPacket.assertions.decisionPacketDoesNotWriteSource,
  'Source approval decision packet must not write source.',
);
assert(
  sourceApprovalDecisionPacket.assertions.approvedDecisionsRequireManualCoordinatorAction,
  'Source approval decision packet must require manual coordinator action for approval decisions.',
);
assert(
  sourceApprovalUpdateProposal.runId === runId,
  'Source approval update proposal must reference the current run id.',
);
assert(
  sourceApprovalUpdateProposal.sourceApprovalId === sourceApproval.id,
  'Source approval update proposal must reference the source approval packet.',
);
assert(
  sourceApprovalUpdateProposal.sourceApprovalDecisionPacketId === sourceApprovalDecisionPacket.id,
  'Source approval update proposal must reference the decision packet.',
);
assert(
  sourceApprovalUpdateProposal.sourcePatchPlanId === sourcePlan.id,
  'Source approval update proposal must reference the source patch plan.',
);
assert(
  sourceApprovalUpdateProposal.assertions.referencesDecisionPacket,
  'Source approval update proposal must prove decision packet reference.',
);
assert(
  sourceApprovalUpdateProposal.assertions.referencesApproval,
  'Source approval update proposal must prove approval reference.',
);
assert(
  sourceApprovalUpdateProposal.assertions.selectedDecisionAllowed,
  'Source approval update proposal must use an allowed decision.',
);
assert(
  sourceApprovalUpdateProposal.assertions.proposalDoesNotMutateApproval,
  'Source approval update proposal must not mutate approval.',
);
assert(
  sourceApprovalUpdateProposal.assertions.proposalDoesNotWriteSource,
  'Source approval update proposal must not write source.',
);
assert(
  sourceApprovalUpdateProposal.assertions.manualApplyRequired,
  'Source approval update proposal must require manual apply.',
);
assert(
  sourceApprovalUpdateApplyReport.runId === runId,
  'Source approval update apply report must reference the current run id.',
);
assert(
  sourceApprovalUpdateApplyReport.sourceApprovalId === sourceApproval.id,
  'Source approval update apply report must reference the source approval packet.',
);
assert(
  sourceApprovalUpdateApplyReport.sourceApprovalUpdateProposalId ===
    sourceApprovalUpdateProposal.id,
  'Source approval update apply report must reference the proposal.',
);
assert(
  sourceApprovalUpdateApplyReport.sourcePatchPlanId === sourcePlan.id,
  'Source approval update apply report must reference the source patch plan.',
);
assert(
  sourceApprovalUpdateApplyReport.assertions.referencesProposal,
  'Source approval update apply report must prove proposal reference.',
);
assert(
  sourceApprovalUpdateApplyReport.assertions.referencesApproval,
  'Source approval update apply report must prove approval reference.',
);
assert(
  sourceApprovalUpdateApplyReport.assertions.baselineMatchesCurrentApproval,
  'Source approval update apply report must prove baseline match.',
);
assert(
  sourceApprovalUpdateApplyReport.assertions.applyRequiresExplicitConfirmation,
  'Source approval update apply report must prove explicit confirmation requirement.',
);
assert(
  sourceApprovalUpdateApplyReport.assertions.proposedApprovalSchemaPreserved,
  'Source approval update apply report must preserve approval schema.',
);
assert(
  sourceApprovalUpdateApplyReport.assertions.dynamicDataExcluded,
  'Source approval update apply report must exclude dynamic data.',
);
assert(
  sourceApplyWorkPackets.runId === runId,
  'Source apply work packets must reference the current run id.',
);
assert(
  sourceApplyWorkPackets.sourcePatchPlanId === sourcePlan.id,
  'Source apply work packets must reference the source patch plan.',
);
assert(
  sourceApplyWorkPackets.sourceApprovalId === sourceApproval.id,
  'Source apply work packets must reference source approval.',
);
assert(
  sourceApplyWorkPackets.approvalStatus === sourceApproval.status,
  'Source apply work packets must record the current approval status.',
);
assert(
  sourceApplyWorkPackets.packets.every(
    packet => packet.schemaVersion === 'source-apply-work-packet/v1',
  ),
  'Every source apply work packet must use source-apply-work-packet/v1.',
);
assert(
  sourceApplyWorkPackets.packets.every(packet => packet.sourcePatchPlanId === sourcePlan.id),
  'Every source apply work packet must reference the source patch plan.',
);
assert(
  sourceApplyWorkPackets.packets.every(packet => packet.sourceApprovalId === sourceApproval.id),
  'Every source apply work packet must reference source approval.',
);
assert(
  sourceApplyWorkPackets.packets.every(
    packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
  ),
  'Every source apply work packet must preserve dynamic data.',
);
assert(
  sourceApplyWorkPackets.assertions.allPacketsReferenceLiveQueueTasks,
  'Source apply work packets must prove live queue task references.',
);
assert(
  sourceApplyWorkPackets.assertions.allPacketsReferenceSourcePatchPlan,
  'Source apply work packets must prove source patch plan references.',
);
assert(
  sourceApplyWorkPackets.assertions.allPacketsReferenceApproval,
  'Source apply work packets must prove approval references.',
);
assert(
  sourceApplyWorkPackets.assertions.allPacketsPreserveDynamicData,
  'Source apply work packets must prove dynamic data preservation.',
);
assert(
  sourceApplyWorkPackets.assertions.selectedTargetGroupPacketFound,
  'Source apply work packets must include a selected target group packet.',
);
if (sourceApproval.status !== 'approved') {
  assert(
    sourceApplyWorkPackets.assertions.pendingApprovalBlocksApply,
    'Source apply work packets must prove pending approval blocks apply.',
  );
}
assert(
  sourceApplyWorkReport.runId === runId,
  'Source apply work report must reference the current run id.',
);
assert(
  sourceApplyWorkReport.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
  'Source apply work report must reference the source apply work packets.',
);
assert(
  sourceApplyWorkReport.sourcePatchPlanId === sourcePlan.id,
  'Source apply work report must reference the source patch plan.',
);
assert(
  sourceApplyWorkReport.sourceApprovalId === sourceApproval.id,
  'Source apply work report must reference the source approval.',
);
assert(
  sourceApplyWorkReport.operationCount ===
    sourceApplyWorkPackets.packets.reduce(
      (total, packet) => total + packet.sourceOperations.length,
      0,
    ),
  'Source apply work report must cover every source work operation.',
);
assert(
  sourceApplyWorkReport.assertions.dynamicDataPreserved,
  'Source apply work report must preserve dynamic data.',
);
assert(
  sourceApplyWorkReport.assertions.noSourceWriteWithoutApproval,
  'Source apply work report must prove no source write without approval.',
);
assert(
  sourceApplyWorkRevertReport.runId === runId,
  'Source apply work revert report must reference the current run id.',
);
assert(
  sourceApplyWorkRevertReport.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
  'Source apply work revert report must reference the source apply work packets.',
);
assert(
  sourceApplyWorkRevertReport.sourcePatchPlanId === sourcePlan.id,
  'Source apply work revert report must reference the source patch plan.',
);
assert(
  sourceApplyWorkRevertReport.sourceApprovalId === sourceApproval.id,
  'Source apply work revert report must reference the source approval.',
);
assert(
  sourceApplyWorkRevertReport.operationCount === sourceApplyWorkReport.operationCount,
  'Source apply work revert report must cover the same operation count as source apply work report.',
);
assert(
  sourceApplyWorkRevertReport.assertions.dynamicDataPreserved,
  'Source apply work revert report must preserve dynamic data.',
);
assert(
  sourceApplyWorkRevertReport.assertions.noSourceWriteWithoutApproval,
  'Source apply work revert report must prove no source write without approval.',
);
assert(
  designDispatchIntegration.runId === runId,
  'Design dispatch integration must reference the current run id.',
);
assert(
  designDispatchIntegration.taskCount === tasks.length,
  'Design dispatch integration must cover every design edit task.',
);
assert(
  designDispatchIntegration.matchedTaskCount === tasks.length,
  'Design dispatch integration must match every design edit task to the parity dispatch queue.',
);
assert(
  designDispatchIntegration.batches.length === batches.length,
  'Design dispatch integration must cover every design edit batch.',
);
assert(
  designDispatchIntegration.assertions.allEditableTasksMatchDispatchItems,
  'Design dispatch integration must prove editable tasks match dispatch items.',
);
assert(
  designDispatchIntegration.assertions.sharedWriteScopeOverridesParallelDispatch,
  'Design dispatch integration must prove shared write scope overrides advisory dispatch.',
);
assert(
  designDispatchIntegration.assertions.visualDispatchQueueIsAdvisoryOnly,
  'Design dispatch integration must keep visual dispatch advisory.',
);
assert(
  designDispatchIntegration.assertions.dynamicDataPreserved,
  'Design dispatch integration must preserve dynamic data.',
);
assert(
  designDispatchIntegration.assertions.noDestructiveSourceWrite,
  'Design dispatch integration must not perform destructive source writes.',
);
assert(
  designDispatchExecutionReport.runId === runId,
  'Design dispatch execution report must reference the current run id.',
);
assert(
  designDispatchExecutionReport.dispatchIntegrationId === designDispatchIntegration.id,
  'Design dispatch execution report must reference dispatch integration.',
);
assert(
  designDispatchExecutionReport.batchCount === designDispatchIntegration.batches.length,
  'Design dispatch execution report must cover every dispatch integration batch.',
);
assert(
  designDispatchExecutionReport.taskCount === tasks.length,
  'Design dispatch execution report must cover every design edit task.',
);
assert(
  designDispatchExecutionReport.assertions.allDispatchBatchesHaveStages,
  'Design dispatch execution report must stage every batch.',
);
assert(
  designDispatchExecutionReport.assertions.allStageTasksReferenceEditTasks,
  'Design dispatch execution report tasks must reference edit tasks.',
);
assert(
  designDispatchExecutionReport.assertions.serialStagesDoNotRunInParallel,
  'Design dispatch execution report must keep serial stages serial.',
);
assert(
  designDispatchExecutionReport.assertions.dryRunDoesNotMutateSource,
  'Design dispatch execution report must not mutate source in dry-run.',
);
assert(
  visualLoopMigrationAudit.runId === runId,
  'Visual loop migration audit must reference the current run id.',
);
assert(
  visualLoopMigrationAudit.fileCount === visualLoopMigrationAudit.entries.length,
  'Visual loop migration audit must cover every classified entry.',
);
assert(
  visualLoopMigrationAudit.assertions.allFilesClassified,
  'Visual loop migration audit must classify every visual-design-loop file.',
);
assert(
  visualLoopMigrationAudit.assertions.generatedArtifactsNotPromotedAsSourceTruth,
  'Visual loop migration audit must keep generated artifacts out of source truth.',
);
assert(
  visualLoopMigrationAudit.assertions.migrationMapRemainsSourceContract,
  'Visual loop migration audit must keep migration map as source contract.',
);
assert(
  componentContractPromotionAudit.runId === runId,
  'Component contract promotion audit must reference the current run id.',
);
assert(
  componentContractPromotionAudit.assertions.schemaShapeValid,
  'Component contract promotion audit must prove schema shape.',
);
assert(
  componentContractPromotionAudit.assertions.allContractsMatchEditableNodes,
  'Component contract promotion audit must prove contracts match editable nodes.',
);
assert(
  componentContractPromotionAudit.assertions.allEditableNodesHaveContracts,
  'Component contract promotion audit must prove editable nodes have contracts.',
);
assert(
  componentContractPromotionAudit.assertions.allContractsPreserveDynamicData,
  'Component contract promotion audit must prove dynamic data policy.',
);
assert(
  componentContractPromotionAudit.componentCount === tasks.length,
  'Component contract promotion audit must cover the current pilot task count.',
);
assert(
  responsibilityExtensionReport.runId === runId,
  'Responsibility extension report must reference the current run id.',
);
assert(
  responsibilityExtensionReport.responsibilityReferencePath.endsWith(
    'design-loop-responsibility-extension-reference.md',
  ),
  'Responsibility extension report must reference the responsibility reference.',
);
assert(
  responsibilityExtensionReport.assertions.referenceLinked,
  'Responsibility extension report must prove reference linkage.',
);
assert(
  responsibilityExtensionReport.assertions.allRecordsHaveGapType,
  'Responsibility extension report must classify every record.',
);
assert(
  responsibilityExtensionReport.assertions.allRecordsHaveResponsibleLayer,
  'Responsibility extension report must assign every record.',
);
assert(
  responsibilityExtensionReport.assertions.allSourceApplyGapsRemainApprovalGated,
  'Responsibility extension report must keep source apply gaps approval gated.',
);
assert(
  responsibilityExtensionReport.assertions.dynamicDataPolicyPreserved,
  'Responsibility extension report must preserve dynamic data policy.',
);
assert(
  lifecycleSupportReport.runId === runId,
  'Lifecycle support report must reference the current run id.',
);
assert(
  lifecycleSupportReport.assertions.referenceLinked,
  'Lifecycle support report must link the responsibility reference.',
);
assert(
  lifecycleSupportReport.assertions.allNodesDeclaredBeforePatchable,
  'Lifecycle support report must prove nodes are declared before patchable.',
);
assert(
  lifecycleSupportReport.assertions.allPatchableNodesPreviewable,
  'Lifecycle support report must prove patchable nodes are previewable.',
);
assert(
  lifecycleSupportReport.assertions.allNodesPreserveDynamicData,
  'Lifecycle support report must preserve dynamic data.',
);
assert(
  lifecycleSupportReport.nodeCount === tasks.length,
  'Lifecycle support report must cover the current pilot task count.',
);
assert(
  scoreDeltaSummary.sourcePatchPlanId === sourcePlan.id,
  'Score delta summary must reference the exported source patch plan.',
);
assert(
  scoreDeltaSummary.sourceApprovalId === sourceApproval.id,
  'Score delta summary must reference the source apply approval.',
);
assert(
  scoreDeltaSummary.sourceApplyReportId === sourceApplyReport.id,
  'Score delta summary must reference the source apply report.',
);
if (sourceRevertReport) {
  assert(
    scoreDeltaSummary.sourceRevertReportId === sourceRevertReport.id,
    'Score delta summary must reference the source revert report.',
  );
}
assert(visualAuditRun.runId === runId, 'Visual audit run must reference the current run id.');
assert(
  scoreDeltaSummary.scorecardPath === visualAuditRun.scorecardPath,
  'Score delta summary and visual audit run must reference the same scorecard.',
);
assert(
  scoreDeltaBaseline.runId === runId,
  'Score delta baseline must reference the current run id.',
);
assert(
  scoreDeltaComparison.runId === runId,
  'Score delta comparison must reference the current run id.',
);
assert(
  scoreDeltaComparison.baselineId === scoreDeltaBaseline.id,
  'Score delta comparison must reference the score delta baseline.',
);
assert(
  scoreDeltaComparison.currentSummaryId === scoreDeltaSummary.id,
  'Score delta comparison must reference the current score delta summary.',
);
if (designOverlaySmoke) {
  assert(
    designOverlaySmoke.runId === runId,
    'Design editor overlay smoke must reference the current run id.',
  );
  assert(designOverlaySmoke.status === 'pass', 'Design editor overlay smoke must pass.');
  assert(
    designOverlaySmoke.result.selectedComponentFound,
    'Design editor overlay smoke must find the selected component.',
  );
  assert(
    designOverlaySmoke.result.overlayFound,
    'Design editor overlay smoke must find the overlay.',
  );
  assert(
    designOverlaySmoke.result.inspectorFound,
    'Design editor overlay smoke must find the inspector.',
  );
}
if (liveQueueSnapshot) {
  assert(
    liveQueueSnapshot.runId === runId,
    'Live queue snapshot must reference the current run id.',
  );
  assert(
    !designOverlaySmoke || liveQueueSnapshot.sourceSmokeId === designOverlaySmoke.id,
    'Live queue snapshot must reference the design overlay smoke report.',
  );
  assert(
    liveQueueSnapshot.snapshot.requests.every(
      request => request.schemaVersion === 'design-edit-request/v1',
    ),
    'Live queue requests must use design-edit-request/v1.',
  );
  assert(
    liveQueueSnapshot.snapshot.tasks.every(task => task.schemaVersion === 'design-edit-task/v1'),
    'Live queue tasks must use design-edit-task/v1.',
  );
  assert(
    liveQueueSnapshot.snapshot.batches.every(
      batch => batch.schemaVersion === 'design-edit-batch/v1',
    ),
    'Live queue batches must use design-edit-batch/v1.',
  );
  assert(
    liveQueueSnapshot.snapshot.tasks.every(task => liveQueueRequestIds.has(task.requestId)),
    'Every live queue task must reference a live queue request.',
  );
  assert(
    [...liveQueueBatchTaskIds].every(taskId => liveQueueTaskIds.has(taskId)),
    'Every live queue batch task id must reference a live queue task.',
  );
  assert(
    liveQueueSnapshot.assertions.selectedTargetGroupRequestFound,
    'Live queue snapshot must prove a selected target group request.',
  );
  assert(
    liveQueueSnapshot.assertions.selectedTargetGroupTaskFound,
    'Live queue snapshot must prove a selected target group task.',
  );
  assert(
    liveQueueSnapshot.assertions.selectedTargetGroupBatchReferenced,
    'Live queue snapshot must prove the selected target group task is batched.',
  );
  assert(
    liveQueueSnapshot.assertions.persistentStorageWritten,
    'Live queue snapshot must prove persistent queue storage was written.',
  );
  assert(
    liveQueueSnapshot.assertions.persistedSelectedTargetGroupRequestFound,
    'Live queue snapshot must prove persistent storage contains the selected target group request.',
  );
  assert(
    liveQueueTargetGroupRequests.length > 0,
    'Live queue snapshot must include at least one selected target group request.',
  );
  assert(
    liveQueueTargetGroupTasks.length > 0,
    'Live queue snapshot must include at least one selected target group task.',
  );
}
if (livePreviewReviewSnapshot) {
  assert(
    livePreviewReviewSnapshot.runId === runId,
    'Live preview review snapshot must reference the current run id.',
  );
  assert(
    !designOverlaySmoke || livePreviewReviewSnapshot.sourceSmokeId === designOverlaySmoke.id,
    'Live preview review snapshot must reference the design overlay smoke report.',
  );
  assert(
    livePreviewReviewSnapshot.assertions.snapshotFound,
    'Live preview review snapshot must prove snapshot exposure.',
  );
  assert(
    livePreviewReviewSnapshot.assertions.activeDecisionFound,
    'Live preview review snapshot must prove active decision exposure.',
  );
  assert(
    livePreviewReviewSnapshot.assertions.pendingTransitionCaptured,
    'Live preview review snapshot must prove pending transition.',
  );
  assert(
    livePreviewReviewSnapshot.assertions.rejectedTransitionCaptured,
    'Live preview review snapshot must prove rejected transition.',
  );
  assert(
    livePreviewReviewSnapshot.assertions.summaryUpdatedAfterRejection,
    'Live preview review snapshot must prove summary update after rejection.',
  );
  assert(
    livePreviewReviewSnapshot.assertions.dynamicDataPreserved,
    'Live preview review snapshot must preserve dynamic data.',
  );
  assert(
    livePreviewReviewSnapshot.assertions.sourceApplyRemainsApprovalGated,
    'Live preview review snapshot must keep source apply approval gated.',
  );
}
assert(
  validation.sourcePatchPlanId === sourcePlan.id,
  'Validation result must reference the exported source patch plan.',
);
assert(
  validation.scoreDeltaPath.endsWith('score-delta.md'),
  'Validation result must expose the score delta markdown path.',
);

const manifest = {
  schemaVersion: 'design-editor-run-manifest/v1',
  runId,
  generatedAt: new Date().toISOString(),
  runDir: path.relative(repoRoot, runDir),
  counts: {
    requests: requests.length,
    editableModelNodes: editableModel.nodes.length,
    editableModelProperties: editableModel.nodes.reduce(
      (total, node) => total + node.editableProperties.length,
      0,
    ),
    editableModelSubparts: editableModel.nodes.reduce(
      (total, node) => total + node.subparts.length,
      0,
    ),
    editableModelSlots: editableModel.nodes.reduce((total, node) => total + node.slots.length, 0),
    tasks: tasks.length,
    batches: batches.length,
    previewPatches: previews.length,
    previewReviewAccepted: previewReview.summary.acceptedCount,
    previewReviewPending: previewReview.summary.pendingCount,
    previewReviewRejected: previewReview.summary.rejectedCount,
    previewReviewSourceApplyBlocked: previewReview.summary.sourceApplyBlockedCount,
    sourcePatchOperations: sourcePlan.cssVariableOperations.length,
    sourceApprovalReviewArtifacts: sourceApproval.reviewArtifacts.length,
    sourceApplyChangedOperations: sourceApplyReport.changedOperations,
    sourceRevertChangedOperations: sourceRevertReport?.changedOperations ?? 0,
    sourceGuardAttempts: sourceApplyGuardReport.attempts.length,
    sourceApprovalReadinessEvidence: sourceApprovalReadinessReport.requiredEvidence.length,
    sourceApprovalReadinessPassedEvidence: sourceApprovalReadinessReport.passedEvidenceCount,
    sourceApprovalReadinessFailedEvidence: sourceApprovalReadinessReport.failedEvidenceCount,
    sourceApprovalDecisionOptions: sourceApprovalDecisionPacket.availableDecisions.length,
    sourceApprovalDecisionAllowedOptions: sourceApprovalDecisionPacket.availableDecisions.filter(
      decision => decision.allowed,
    ).length,
    sourceApprovalProposalChangedFields: sourceApprovalUpdateProposal.changeSummary.filter(
      change => change.changed,
    ).length,
    sourceApprovalProposalApplyChangedFields: sourceApprovalUpdateApplyReport.changedFields,
    sourceApplyWorkPackets: sourceApplyWorkPackets.packets.length,
    sourceApplyWorkPacketOperations: sourceApplyWorkPackets.packets.reduce(
      (total, packet) => total + packet.sourceOperations.length,
      0,
    ),
    sourceApplyWorkTargetGroupPackets: sourceApplyWorkPackets.packets.filter(
      packet => packet.targetOverlayIds.length > 0,
    ).length,
    sourceApplyWorkChangedOperations: sourceApplyWorkReport.changedOperations,
    sourceApplyWorkRevertChangedOperations: sourceApplyWorkRevertReport.changedOperations,
    sourceApplyWorkBlockedPackets: sourceApplyWorkReport.blockedPacketCount,
    dispatchIntegrationRecommendations: designDispatchIntegration.recommendations.length,
    dispatchIntegrationBatches: designDispatchIntegration.batches.length,
    dispatchIntegrationMatchedTasks: designDispatchIntegration.matchedTaskCount,
    dispatchExecutionStages: designDispatchExecutionReport.stageCount,
    dispatchExecutionTasks: designDispatchExecutionReport.taskCount,
    dispatchExecutionBlockedStages: designDispatchExecutionReport.blockedStageCount,
    visualLoopMigrationFiles: visualLoopMigrationAudit.fileCount,
    visualLoopMigrationActive: visualLoopMigrationAudit.summary.active,
    visualLoopMigrationReference: visualLoopMigrationAudit.summary.reference,
    visualLoopMigrationArchive: visualLoopMigrationAudit.summary.archive,
    visualLoopMigrationGenerated: visualLoopMigrationAudit.summary.generated,
    componentContractCount: componentContractPromotionAudit.componentCount,
    componentContractMatchedCount: componentContractPromotionAudit.matchedComponentCount,
    componentContractEditableNodeCount: componentContractPromotionAudit.editableNodeCount,
    responsibilityExtensionRecords: responsibilityExtensionReport.recordCount,
    lifecycleSupportedNodes: lifecycleSupportReport.fullySupportedNodeCount,
    visualAuditReviewArtifacts: visualAuditRun.reviewArtifacts.length,
    scoreDeltaComponents: scoreDeltaSummary.components.length,
    scoreDeltaComparedComponents: scoreDeltaComparison.componentDeltas.length,
    designOverlaySmokeReports: designOverlaySmoke ? 1 : 0,
    liveQueueRequests: liveQueueSnapshot?.snapshot.requests.length || 0,
    liveQueueTasks: liveQueueSnapshot?.snapshot.tasks.length || 0,
    liveQueueBatches: liveQueueSnapshot?.snapshot.batches.length || 0,
    liveQueueTargetGroupRequests: liveQueueTargetGroupRequests.length,
    liveQueueTargetGroupTasks: liveQueueTargetGroupTasks.length,
    livePreviewReviewSnapshots: livePreviewReviewSnapshot ? 1 : 0,
    livePreviewReviewAccepted: livePreviewReviewSnapshot?.interaction.finalAcceptedCount || 0,
    livePreviewReviewRejected: livePreviewReviewSnapshot?.interaction.finalRejectedCount || 0,
    validationChecks: validation.checks.length,
  },
  nodes: taskNodeIds,
  statuses: {
    requests: unique(requests.map(request => request.status)),
    tasks: unique(tasks.map(task => task.status)),
    batches: unique(batches.map(batch => batch.status)),
    validation: validation.status,
  },
  validation: {
    id: validation.id,
    sourcePatchPlanId: validation.sourcePatchPlanId,
    scoreDeltaPath: validation.scoreDeltaPath,
  },
  editableModel: {
    schemaVersion: editableModel.schemaVersion,
    surfaceId: editableModel.surfaceId,
    sourcePlan: editableModel.sourcePlan,
    nodeCount: editableModel.nodes.length,
    propertyCount: editableModel.nodes.reduce(
      (total, node) => total + node.editableProperties.length,
      0,
    ),
    subpartCount: editableModel.nodes.reduce((total, node) => total + node.subparts.length, 0),
    slotCount: editableModel.nodes.reduce((total, node) => total + node.slots.length, 0),
  },
  sourcePatchPlan: {
    id: sourcePlan.id,
    status: sourcePlan.status,
    acceptedPreviewPatchIds: sourcePlan.acceptedPreviewPatchIds,
    writeScopes: sourcePlan.writeScopes,
  },
  previewReviewReport: {
    id: previewReview.id,
    sourcePatchPlanId: previewReview.sourcePatchPlanId,
    sourceApprovalId: previewReview.sourceApprovalId,
    sourceApprovalStatus: previewReview.sourceApprovalStatus,
    previewCount: previewReview.summary.previewCount,
    acceptedCount: previewReview.summary.acceptedCount,
    pendingCount: previewReview.summary.pendingCount,
    rejectedCount: previewReview.summary.rejectedCount,
    sourceApplyBlockedCount: previewReview.summary.sourceApplyBlockedCount,
  },
  sourceApproval: {
    id: sourceApproval.id,
    status: sourceApproval.status,
    sourcePatchPlanId: sourceApproval.sourcePatchPlanId,
    approvedModes: sourceApproval.approvedModes,
    reviewArtifacts: sourceApproval.reviewArtifacts,
  },
  sourceApplyReport: {
    id: sourceApplyReport.id,
    mode: sourceApplyReport.mode,
    status: sourceApplyReport.status,
    sourcePatchPlanId: sourceApplyReport.sourcePatchPlanId,
    changedOperations: sourceApplyReport.changedOperations,
    totalOperations: sourceApplyReport.totalOperations,
  },
  sourceRevertReport: sourceRevertReport
    ? {
        id: sourceRevertReport.id,
        mode: sourceRevertReport.mode,
        status: sourceRevertReport.status,
        sourcePatchPlanId: sourceRevertReport.sourcePatchPlanId,
        changedOperations: sourceRevertReport.changedOperations,
        totalOperations: sourceRevertReport.totalOperations,
      }
    : null,
  sourceApplyGuardReport: {
    id: sourceApplyGuardReport.id,
    status: sourceApplyGuardReport.status,
    sourceApprovalId: sourceApplyGuardReport.sourceApprovalId,
    sourcePatchPlanId: sourceApplyGuardReport.sourcePatchPlanId,
    approvalStatus: sourceApplyGuardReport.approvalStatus,
    attempts: sourceApplyGuardReport.attempts.length,
    blockedAttempts: sourceApplyGuardReport.attempts.filter(attempt => attempt.blocked).length,
  },
  sourceApprovalReadinessReport: {
    id: sourceApprovalReadinessReport.id,
    status: sourceApprovalReadinessReport.recommendation,
    sourceApprovalId: sourceApprovalReadinessReport.sourceApprovalId,
    sourcePatchPlanId: sourceApprovalReadinessReport.sourcePatchPlanId,
    approvalStatus: sourceApprovalReadinessReport.approvalStatus,
    readyForCoordinatorReview: sourceApprovalReadinessReport.readyForCoordinatorReview,
    destructiveApplyAllowed: sourceApprovalReadinessReport.destructiveApplyAllowed,
    destructiveRevertAllowed: sourceApprovalReadinessReport.destructiveRevertAllowed,
    evidenceCount: sourceApprovalReadinessReport.requiredEvidence.length,
    passedEvidenceCount: sourceApprovalReadinessReport.passedEvidenceCount,
    failedEvidenceCount: sourceApprovalReadinessReport.failedEvidenceCount,
  },
  sourceApprovalDecisionPacket: {
    id: sourceApprovalDecisionPacket.id,
    status: sourceApprovalDecisionPacket.packetStatus,
    recommendedDecision: sourceApprovalDecisionPacket.recommendedDecision,
    sourceApprovalId: sourceApprovalDecisionPacket.sourceApprovalId,
    sourceApprovalReadinessReportId: sourceApprovalDecisionPacket.sourceApprovalReadinessReportId,
    sourcePatchPlanId: sourceApprovalDecisionPacket.sourcePatchPlanId,
    currentApprovalStatus: sourceApprovalDecisionPacket.currentApprovalStatus,
    decisionCount: sourceApprovalDecisionPacket.availableDecisions.length,
    allowedDecisionCount: sourceApprovalDecisionPacket.availableDecisions.filter(
      decision => decision.allowed,
    ).length,
    approvedDecisionCount: sourceApprovalDecisionPacket.availableDecisions.filter(
      decision => decision.resultingStatus === 'approved',
    ).length,
  },
  sourceApprovalUpdateProposal: {
    id: sourceApprovalUpdateProposal.id,
    status: sourceApprovalUpdateProposal.proposalStatus,
    selectedDecisionId: sourceApprovalUpdateProposal.selectedDecisionId,
    sourceApprovalId: sourceApprovalUpdateProposal.sourceApprovalId,
    sourceApprovalDecisionPacketId: sourceApprovalUpdateProposal.sourceApprovalDecisionPacketId,
    sourcePatchPlanId: sourceApprovalUpdateProposal.sourcePatchPlanId,
    writeTarget: sourceApprovalUpdateProposal.writeTarget,
    changedFieldCount: sourceApprovalUpdateProposal.changeSummary.filter(change => change.changed)
      .length,
    requiresManualApply: sourceApprovalUpdateProposal.requiresManualApply,
    writesSource: sourceApprovalUpdateProposal.writesSource,
  },
  sourceApprovalUpdateApplyReport: {
    id: sourceApprovalUpdateApplyReport.id,
    mode: sourceApprovalUpdateApplyReport.mode,
    status: sourceApprovalUpdateApplyReport.status,
    sourceApprovalId: sourceApprovalUpdateApplyReport.sourceApprovalId,
    sourceApprovalUpdateProposalId: sourceApprovalUpdateApplyReport.sourceApprovalUpdateProposalId,
    sourcePatchPlanId: sourceApprovalUpdateApplyReport.sourcePatchPlanId,
    baselineMatchesCurrentApproval: sourceApprovalUpdateApplyReport.baselineMatchesCurrentApproval,
    changedFields: sourceApprovalUpdateApplyReport.changedFields,
    wroteApproval: sourceApprovalUpdateApplyReport.wroteApproval,
    destructiveWriteAllowed: sourceApprovalUpdateApplyReport.destructiveWriteAllowed,
  },
  sourceApplyWorkPackets: {
    id: sourceApplyWorkPackets.id,
    sourcePatchPlanId: sourceApplyWorkPackets.sourcePatchPlanId,
    sourceApprovalId: sourceApplyWorkPackets.sourceApprovalId,
    approvalStatus: sourceApplyWorkPackets.approvalStatus,
    packetCount: sourceApplyWorkPackets.packets.length,
    packetIds: [...sourceApplyWorkPacketIds],
    targetGroupPacketCount: sourceApplyWorkPackets.packets.filter(
      packet => packet.targetOverlayIds.length > 0,
    ).length,
    blockedPendingApprovalCount: sourceApplyWorkPackets.packets.filter(
      packet => packet.status === 'blocked-pending-approval',
    ).length,
    sourceOperationCount: sourceApplyWorkPackets.packets.reduce(
      (total, packet) => total + packet.sourceOperations.length,
      0,
    ),
    selectedTargetGroupPacketFound:
      sourceApplyWorkPackets.assertions.selectedTargetGroupPacketFound,
    pendingApprovalBlocksApply: sourceApplyWorkPackets.assertions.pendingApprovalBlocksApply,
  },
  sourceApplyWorkReport: {
    id: sourceApplyWorkReport.id,
    mode: sourceApplyWorkReport.mode,
    status: sourceApplyWorkReport.status,
    sourceApplyWorkPacketsId: sourceApplyWorkReport.sourceApplyWorkPacketsId,
    sourcePatchPlanId: sourceApplyWorkReport.sourcePatchPlanId,
    sourceApprovalId: sourceApplyWorkReport.sourceApprovalId,
    operationCount: sourceApplyWorkReport.operationCount,
    changedOperations: sourceApplyWorkReport.changedOperations,
    blockedPacketCount: sourceApplyWorkReport.blockedPacketCount,
    destructiveWriteAllowed: sourceApplyWorkReport.destructiveWriteAllowed,
  },
  sourceApplyWorkRevertReport: {
    id: sourceApplyWorkRevertReport.id,
    mode: sourceApplyWorkRevertReport.mode,
    status: sourceApplyWorkRevertReport.status,
    sourceApplyWorkPacketsId: sourceApplyWorkRevertReport.sourceApplyWorkPacketsId,
    sourcePatchPlanId: sourceApplyWorkRevertReport.sourcePatchPlanId,
    sourceApprovalId: sourceApplyWorkRevertReport.sourceApprovalId,
    operationCount: sourceApplyWorkRevertReport.operationCount,
    changedOperations: sourceApplyWorkRevertReport.changedOperations,
    blockedPacketCount: sourceApplyWorkRevertReport.blockedPacketCount,
    destructiveWriteAllowed: sourceApplyWorkRevertReport.destructiveWriteAllowed,
  },
  designDispatchIntegration: {
    id: designDispatchIntegration.id,
    sourceDispatchQueuePath: designDispatchIntegration.sourceDispatchQueuePath,
    taskCount: designDispatchIntegration.taskCount,
    matchedTaskCount: designDispatchIntegration.matchedTaskCount,
    dispatchItemCount: designDispatchIntegration.dispatchItemCount,
    recommendationCount: designDispatchIntegration.recommendations.length,
    batchCount: designDispatchIntegration.batches.length,
    sharedWriteScopeOverridesParallelDispatch:
      designDispatchIntegration.assertions.sharedWriteScopeOverridesParallelDispatch,
    visualDispatchQueueIsAdvisoryOnly:
      designDispatchIntegration.assertions.visualDispatchQueueIsAdvisoryOnly,
  },
  designDispatchExecutionReport: {
    id: designDispatchExecutionReport.id,
    mode: designDispatchExecutionReport.mode,
    status: designDispatchExecutionReport.status,
    dispatchIntegrationId: designDispatchExecutionReport.dispatchIntegrationId,
    batchCount: designDispatchExecutionReport.batchCount,
    stageCount: designDispatchExecutionReport.stageCount,
    taskCount: designDispatchExecutionReport.taskCount,
    blockedStageCount: designDispatchExecutionReport.blockedStageCount,
  },
  visualLoopMigrationAudit: {
    id: visualLoopMigrationAudit.id,
    sourceRoot: visualLoopMigrationAudit.sourceRoot,
    migrationMapPath: visualLoopMigrationAudit.migrationMapPath,
    fileCount: visualLoopMigrationAudit.fileCount,
    summary: visualLoopMigrationAudit.summary,
    allFilesClassified: visualLoopMigrationAudit.assertions.allFilesClassified,
    generatedArtifactsNotPromotedAsSourceTruth:
      visualLoopMigrationAudit.assertions.generatedArtifactsNotPromotedAsSourceTruth,
    migrationMapRemainsSourceContract:
      visualLoopMigrationAudit.assertions.migrationMapRemainsSourceContract,
  },
  componentContractPromotionAudit: {
    id: componentContractPromotionAudit.id,
    contractSetPath: componentContractPromotionAudit.contractSetPath,
    contractSetId: componentContractPromotionAudit.contractSetId,
    surfaceId: componentContractPromotionAudit.surfaceId,
    componentCount: componentContractPromotionAudit.componentCount,
    editableNodeCount: componentContractPromotionAudit.editableNodeCount,
    matchedComponentCount: componentContractPromotionAudit.matchedComponentCount,
    allContractsMatchEditableNodes:
      componentContractPromotionAudit.assertions.allContractsMatchEditableNodes,
    allContractsPreserveDynamicData:
      componentContractPromotionAudit.assertions.allContractsPreserveDynamicData,
  },
  responsibilityExtensionReport: {
    id: responsibilityExtensionReport.id,
    referencePath: responsibilityExtensionReport.responsibilityReferencePath,
    recordCount: responsibilityExtensionReport.recordCount,
    gapTypeCounts: responsibilityExtensionReport.gapTypeCounts,
    ownerCounts: responsibilityExtensionReport.ownerCounts,
    referenceLinked: responsibilityExtensionReport.assertions.referenceLinked,
    allRecordsHaveGapType: responsibilityExtensionReport.assertions.allRecordsHaveGapType,
    allRecordsHaveResponsibleLayer:
      responsibilityExtensionReport.assertions.allRecordsHaveResponsibleLayer,
    allSourceApplyGapsRemainApprovalGated:
      responsibilityExtensionReport.assertions.allSourceApplyGapsRemainApprovalGated,
    dynamicDataPolicyPreserved: responsibilityExtensionReport.assertions.dynamicDataPolicyPreserved,
  },
  lifecycleSupportReport: {
    id: lifecycleSupportReport.id,
    referencePath: lifecycleSupportReport.referencePath,
    nodeCount: lifecycleSupportReport.nodeCount,
    fullySupportedNodeCount: lifecycleSupportReport.fullySupportedNodeCount,
    stateCounts: lifecycleSupportReport.stateCounts,
    referenceLinked: lifecycleSupportReport.assertions.referenceLinked,
    allNodesDeclaredBeforePatchable:
      lifecycleSupportReport.assertions.allNodesDeclaredBeforePatchable,
    allPatchableNodesPreviewable: lifecycleSupportReport.assertions.allPatchableNodesPreviewable,
    allNodesPreserveDynamicData: lifecycleSupportReport.assertions.allNodesPreserveDynamicData,
    allNodesHaveValidationState: lifecycleSupportReport.assertions.allNodesHaveValidationState,
    allNodesHaveBatchState: lifecycleSupportReport.assertions.allNodesHaveBatchState,
  },
  visualAuditRun: {
    id: visualAuditRun.id,
    mode: visualAuditRun.mode,
    status: visualAuditRun.status,
    scorecardGeneratedAt: visualAuditRun.scorecardGeneratedAt,
    preflightStatus: visualAuditRun.preflightStatus,
    failedCheckCount: visualAuditRun.failedCheckCount,
  },
  scoreDeltaSummary: {
    id: scoreDeltaSummary.id,
    status: scoreDeltaSummary.status,
    measuredComponentCount: scoreDeltaSummary.measuredComponentCount,
    targetComponentCount: scoreDeltaSummary.targetComponentCount,
    averageCurrentScore: scoreDeltaSummary.averageCurrentScore,
    averageMaskedVisualSimilarity: scoreDeltaSummary.averageMaskedVisualSimilarity,
    averageDiffPercent: scoreDeltaSummary.averageDiffPercent,
  },
  scoreDeltaComparison: {
    id: scoreDeltaComparison.id,
    status: scoreDeltaComparison.status,
    baselineId: scoreDeltaComparison.baselineId,
    currentSummaryId: scoreDeltaComparison.currentSummaryId,
    averageCurrentScoreDelta: scoreDeltaComparison.averageCurrentScoreDelta,
    averageMaskedVisualSimilarityDelta: scoreDeltaComparison.averageMaskedVisualSimilarityDelta,
    averageDiffPercentDelta: scoreDeltaComparison.averageDiffPercentDelta,
  },
  designOverlaySmoke: designOverlaySmoke
    ? {
        id: designOverlaySmoke.id,
        status: designOverlaySmoke.status,
        url: designOverlaySmoke.url,
        selectedComponentFound: designOverlaySmoke.result.selectedComponentFound,
        overlayFound: designOverlaySmoke.result.overlayFound,
        subpartOverlayCount: designOverlaySmoke.result.subpartOverlayCount,
        selectedSubpartOverlayFound: designOverlaySmoke.result.selectedSubpartOverlayFound,
        selectedSubpartOverlayCount: designOverlaySmoke.result.selectedSubpartOverlayCount,
        inspectorFound: designOverlaySmoke.result.inspectorFound,
        selectedInspectorTargetFound: designOverlaySmoke.result.selectedInspectorTargetFound,
        queuedTargetGroupFound: designOverlaySmoke.result.queuedTargetGroupFound,
        overlayLabel: designOverlaySmoke.result.overlayLabel,
      }
    : null,
  liveQueueSnapshot: liveQueueSnapshot
    ? {
        id: liveQueueSnapshot.id,
        runId: liveQueueSnapshot.runId,
        sourceSmokeId: liveQueueSnapshot.sourceSmokeId,
        requestCount: liveQueueSnapshot.snapshot.requests.length,
        taskCount: liveQueueSnapshot.snapshot.tasks.length,
        batchCount: liveQueueSnapshot.snapshot.batches.length,
        targetGroupRequestCount: liveQueueTargetGroupRequests.length,
        targetGroupTaskCount: liveQueueTargetGroupTasks.length,
        selectedTargetGroupRequestFound:
          liveQueueSnapshot.assertions.selectedTargetGroupRequestFound,
        selectedTargetGroupTaskFound: liveQueueSnapshot.assertions.selectedTargetGroupTaskFound,
        selectedTargetGroupBatchReferenced:
          liveQueueSnapshot.assertions.selectedTargetGroupBatchReferenced,
        persistentStorageWritten: liveQueueSnapshot.assertions.persistentStorageWritten,
        persistedSelectedTargetGroupRequestFound:
          liveQueueSnapshot.assertions.persistedSelectedTargetGroupRequestFound,
      }
    : null,
  livePreviewReviewSnapshot: livePreviewReviewSnapshot
    ? {
        id: livePreviewReviewSnapshot.id,
        runId: livePreviewReviewSnapshot.runId,
        sourceSmokeId: livePreviewReviewSnapshot.sourceSmokeId,
        activeNodeId: livePreviewReviewSnapshot.snapshot.activeNodeId,
        initialStatus: livePreviewReviewSnapshot.interaction.initialStatus,
        pendingStatus: livePreviewReviewSnapshot.interaction.pendingStatus,
        rejectedStatus: livePreviewReviewSnapshot.interaction.rejectedStatus,
        finalAcceptedCount: livePreviewReviewSnapshot.interaction.finalAcceptedCount,
        finalPendingCount: livePreviewReviewSnapshot.interaction.finalPendingCount,
        finalRejectedCount: livePreviewReviewSnapshot.interaction.finalRejectedCount,
        pendingTransitionCaptured: livePreviewReviewSnapshot.assertions.pendingTransitionCaptured,
        rejectedTransitionCaptured: livePreviewReviewSnapshot.assertions.rejectedTransitionCaptured,
        summaryUpdatedAfterRejection:
          livePreviewReviewSnapshot.assertions.summaryUpdatedAfterRejection,
        dynamicDataPreserved: livePreviewReviewSnapshot.assertions.dynamicDataPreserved,
        sourceApplyRemainsApprovalGated:
          livePreviewReviewSnapshot.assertions.sourceApplyRemainsApprovalGated,
      }
    : null,
  crossReference: {
    allTasksReferenceRequests: true,
    editableModelReferencesPlan: editableModel.sourcePlan.endsWith(
      'frontend-design-loop-editor-development-plan.md',
    ),
    editableModelCoversTasks: editableModel.nodes.every(node => taskNodeIds.includes(node.id)),
    editableModelIncludesContractSlots: editableModel.nodes.every(
      node => node.subparts.length > 0 && node.slots.length > 0,
    ),
    allBatchTasksReferenceTasks: true,
    allPreviewPatchesReferenceTasks: true,
    allRequestedNodesHaveTasks: true,
    previewReviewReferencesSourcePatchPlan: previewReview.sourcePatchPlanId === sourcePlan.id,
    previewReviewReferencesSourceApproval: previewReview.sourceApprovalId === sourceApproval.id,
    previewReviewCoversPreviewPatches: [...previewPatchIds].every(previewPatchId =>
      previewReviewPatchIds.has(previewPatchId),
    ),
    previewReviewAcceptedPreviewsMatchSourcePlan:
      previewReview.summary.acceptedCount === sourcePlan.acceptedPreviewPatchIds.length,
    previewReviewKeepsSourceApplyGated:
      sourceApproval.status === 'approved'
        ? sourceApproval.approvedModes.includes('apply')
        : previewReview.assertions.sourceApplyRemainsApprovalGated,
    previewReviewPreservesDynamicData: previewReview.assertions.dynamicDataPreserved,
    allSourcePlanPreviewPatchesReferencePreviews: true,
    allSourcePlanOperationTargetsAreWriteScopes: true,
    sourceApprovalReferencesSourcePatchPlan: true,
    sourceApplyReportReferencesSourcePatchPlan: true,
    sourceRevertReportReferencesSourcePatchPlan: Boolean(sourceRevertReport),
    sourceApplyGuardReferencesApproval: true,
    sourceApplyGuardReferencesSourcePatchPlan: true,
    sourceApprovalReadinessReferencesApproval:
      sourceApprovalReadinessReport.sourceApprovalId === sourceApproval.id,
    sourceApprovalReadinessReferencesSourcePatchPlan:
      sourceApprovalReadinessReport.sourcePatchPlanId === sourcePlan.id,
    sourceApprovalReadinessEvidencePasses:
      sourceApprovalReadinessReport.failedEvidenceCount === 0 &&
      sourceApprovalReadinessReport.missingEvidence.length === 0,
    sourceApprovalReadinessKeepsWritesGated:
      sourceApprovalReadinessReport.assertions.destructiveWritesRemainGated,
    sourceApprovalDecisionReferencesApproval:
      sourceApprovalDecisionPacket.sourceApprovalId === sourceApproval.id,
    sourceApprovalDecisionReferencesReadiness:
      sourceApprovalDecisionPacket.sourceApprovalReadinessReportId ===
      sourceApprovalReadinessReport.id,
    sourceApprovalDecisionReferencesSourcePatchPlan:
      sourceApprovalDecisionPacket.sourcePatchPlanId === sourcePlan.id,
    sourceApprovalDecisionDoesNotWriteSource:
      sourceApprovalDecisionPacket.assertions.decisionPacketDoesNotWriteSource,
    sourceApprovalDecisionRequiresManualCoordinatorAction:
      sourceApprovalDecisionPacket.assertions.approvedDecisionsRequireManualCoordinatorAction,
    sourceApprovalProposalReferencesApproval:
      sourceApprovalUpdateProposal.sourceApprovalId === sourceApproval.id,
    sourceApprovalProposalReferencesDecision:
      sourceApprovalUpdateProposal.sourceApprovalDecisionPacketId ===
      sourceApprovalDecisionPacket.id,
    sourceApprovalProposalReferencesSourcePatchPlan:
      sourceApprovalUpdateProposal.sourcePatchPlanId === sourcePlan.id,
    sourceApprovalProposalDoesNotWriteSource:
      sourceApprovalUpdateProposal.assertions.proposalDoesNotWriteSource,
    sourceApprovalProposalRequiresManualApply:
      sourceApprovalUpdateProposal.assertions.manualApplyRequired,
    sourceApprovalProposalApplyReferencesProposal:
      sourceApprovalUpdateApplyReport.sourceApprovalUpdateProposalId ===
      sourceApprovalUpdateProposal.id,
    sourceApprovalProposalApplyReferencesApproval:
      sourceApprovalUpdateApplyReport.sourceApprovalId === sourceApproval.id,
    sourceApprovalProposalApplyMatchesBaseline:
      sourceApprovalUpdateApplyReport.assertions.baselineMatchesCurrentApproval,
    sourceApprovalProposalApplyDryRunDoesNotWriteApproval:
      sourceApprovalUpdateApplyReport.assertions.dryRunDoesNotWriteApproval,
    sourceApprovalProposalApplyRequiresExplicitConfirmation:
      sourceApprovalUpdateApplyReport.assertions.applyRequiresExplicitConfirmation,
    sourceApplyWorkPacketsReferenceSourcePatchPlan: true,
    sourceApplyWorkPacketsReferenceApproval: true,
    sourceApplyWorkPacketsReferenceLiveQueueTasks: Boolean(
      liveQueueSnapshot &&
      [...sourceApplyWorkPacketTaskIds].every(taskId => liveQueueTaskIds.has(taskId)),
    ),
    sourceApplyWorkPacketsPreserveDynamicData:
      sourceApplyWorkPackets.assertions.allPacketsPreserveDynamicData,
    sourceApplyWorkPacketsIncludeTargetGroup:
      sourceApplyWorkPackets.assertions.selectedTargetGroupPacketFound,
    sourceApplyWorkPacketsBlockedByApproval:
      sourceApproval.status === 'approved'
        ? sourceApplyWorkPackets.packets.every(
            packet =>
              packet.status === 'approved' || packet.status === 'blocked-no-source-operations',
          )
        : sourceApplyWorkPackets.assertions.pendingApprovalBlocksApply,
    sourceApplyWorkReportReferencesPackets:
      sourceApplyWorkReport.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
    sourceApplyWorkReportReferencesApproval:
      sourceApplyWorkReport.sourceApprovalId === sourceApproval.id,
    sourceApplyWorkReportPreservesDynamicData:
      sourceApplyWorkReport.assertions.dynamicDataPreserved,
    sourceApplyWorkReportBlocksPendingApproval:
      sourceApproval.status === 'approved'
        ? sourceApplyWorkReport.status === 'pass' && sourceApplyWorkReport.destructiveWriteAllowed
        : sourceApplyWorkReport.status === 'blocked-pending-approval',
    sourceApplyWorkRevertReportReferencesPackets:
      sourceApplyWorkRevertReport.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
    sourceApplyWorkRevertReportReferencesApproval:
      sourceApplyWorkRevertReport.sourceApprovalId === sourceApproval.id,
    designDispatchIntegrationReferencesTasks: designDispatchIntegration.taskCount === tasks.length,
    designDispatchIntegrationReferencesBatches:
      designDispatchIntegration.batches.length === batches.length,
    designDispatchIntegrationMatchesDispatchItems:
      designDispatchIntegration.assertions.allEditableTasksMatchDispatchItems,
    designDispatchIntegrationKeepsDispatchAdvisory:
      designDispatchIntegration.assertions.visualDispatchQueueIsAdvisoryOnly,
    designDispatchExecutionReferencesIntegration:
      designDispatchExecutionReport.dispatchIntegrationId === designDispatchIntegration.id,
    designDispatchExecutionCoversTasks: designDispatchExecutionReport.taskCount === tasks.length,
    designDispatchExecutionDoesNotMutateSource:
      designDispatchExecutionReport.assertions.dryRunDoesNotMutateSource,
    designDispatchExecutionSchedulesValidation:
      designDispatchExecutionReport.assertions.validationScheduledAfterEachStage,
    visualLoopMigrationAuditClassifiesAllFiles:
      visualLoopMigrationAudit.assertions.allFilesClassified,
    visualLoopMigrationAuditProtectsGeneratedArtifacts:
      visualLoopMigrationAudit.assertions.generatedArtifactsNotPromotedAsSourceTruth,
    visualLoopMigrationAuditReferencesMigrationMap:
      visualLoopMigrationAudit.migrationMapPath.endsWith('migration-map.md'),
    componentContractPromotionAuditMatchesEditableNodes:
      componentContractPromotionAudit.assertions.allContractsMatchEditableNodes,
    componentContractPromotionAuditPreservesDynamicData:
      componentContractPromotionAudit.assertions.allContractsPreserveDynamicData,
    componentContractPromotionAuditCoversPilotTasks:
      componentContractPromotionAudit.componentCount === tasks.length,
    responsibilityExtensionReferencesGovernance:
      responsibilityExtensionReport.assertions.referenceLinked,
    responsibilityExtensionClassifiesAllRecords:
      responsibilityExtensionReport.assertions.allRecordsHaveGapType,
    responsibilityExtensionAssignsOwners:
      responsibilityExtensionReport.assertions.allRecordsHaveResponsibleLayer,
    responsibilityExtensionKeepsSourceApplyGated:
      responsibilityExtensionReport.assertions.allSourceApplyGapsRemainApprovalGated,
    responsibilityExtensionPreservesDynamicData:
      responsibilityExtensionReport.assertions.dynamicDataPolicyPreserved,
    lifecycleSupportReferencesGovernance: lifecycleSupportReport.assertions.referenceLinked,
    lifecycleSupportCoversEditableNodes:
      lifecycleSupportReport.nodeCount === editableModel.nodes.length,
    lifecycleSupportDeclaresBeforePatchable:
      lifecycleSupportReport.assertions.allNodesDeclaredBeforePatchable,
    lifecycleSupportPatchableNodesPreviewable:
      lifecycleSupportReport.assertions.allPatchableNodesPreviewable,
    lifecycleSupportPreservesDynamicData:
      lifecycleSupportReport.assertions.allNodesPreserveDynamicData,
    visualAuditReferencesScorecard: true,
    scoreDeltaReferencesSourcePatchPlan: true,
    scoreDeltaReferencesVisualAuditScorecard: true,
    scoreDeltaReferencesApplyArtifacts: true,
    scoreDeltaComparisonReferencesBaseline: true,
    scoreDeltaComparisonReferencesSummary: true,
    designOverlaySmokeReferencesRun: Boolean(designOverlaySmoke),
    liveQueueSnapshotReferencesRun: Boolean(liveQueueSnapshot),
    liveQueueSnapshotReferencesSmoke: Boolean(
      liveQueueSnapshot &&
      (!designOverlaySmoke || liveQueueSnapshot.sourceSmokeId === designOverlaySmoke.id),
    ),
    livePreviewReviewSnapshotReferencesRun: Boolean(livePreviewReviewSnapshot),
    livePreviewReviewSnapshotReferencesSmoke: Boolean(
      livePreviewReviewSnapshot &&
      (!designOverlaySmoke || livePreviewReviewSnapshot.sourceSmokeId === designOverlaySmoke.id),
    ),
    livePreviewReviewSnapshotCapturesTransitions: Boolean(
      livePreviewReviewSnapshot?.assertions.pendingTransitionCaptured &&
      livePreviewReviewSnapshot.assertions.rejectedTransitionCaptured,
    ),
    livePreviewReviewSnapshotPreservesDynamicData: Boolean(
      livePreviewReviewSnapshot?.assertions.dynamicDataPreserved,
    ),
    liveQueueTasksReferenceRequests: Boolean(
      liveQueueSnapshot &&
      liveQueueSnapshot.snapshot.tasks.every(task => liveQueueRequestIds.has(task.requestId)),
    ),
    liveQueueBatchTasksReferenceTasks: Boolean(
      liveQueueSnapshot && [...liveQueueBatchTaskIds].every(taskId => liveQueueTaskIds.has(taskId)),
    ),
    liveQueuePersistenceWritten: Boolean(liveQueueSnapshot?.assertions.persistentStorageWritten),
    liveQueuePersistenceHasTargetGroupRequest: Boolean(
      liveQueueSnapshot?.assertions.persistedSelectedTargetGroupRequestFound,
    ),
    validationReferencesSourcePatchPlan: true,
  },
};

await writeFile(path.join(runDir, 'run-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  `design editor run manifest exported: ${path.relative(repoRoot, path.join(runDir, 'run-manifest.json'))}`,
);
