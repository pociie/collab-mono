import { access, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import type { RuntimeContext } from '../context/runtime-context.js';

export const DEFAULT_DESIGN_EDITOR_RUN_ID = '2026-07-09-module-priority-preview-scaffold';
export const DESIGN_EDITOR_ARTIFACT_ROOT = 'resources/artifacts/design-editor';

export type DesignEditorCapability =
  | 'editable-model'
  | 'visible-control-model'
  | 'queue-read'
  | 'queue-write'
  | 'ai-design-variant-write'
  | 'batch-plan-read'
  | 'preview-patch-write'
  | 'preview-review-write'
  | 'source-plan-read'
  | 'validation-read'
  | 'next-actions-read'
  | 'source-apply-artifact-read'
  | 'source-candidate-write'
  | 'source-candidate-plan-write'
  | 'source-candidate-work-packet-write'
  | 'source-candidate-merge-proposal-write'
  | 'source-candidate-merge-apply-report-write';

export interface EditableProperty {
  id: string;
  label?: string;
  controlType?: string;
  category?: string;
  valueType?: string;
  kind?: string;
  options?: unknown[];
  source?: string;
  description?: string;
}

export interface EditableNode {
  id: string;
  label?: string;
  componentName?: string;
  editableProperties?: EditableProperty[];
  subparts?: unknown[];
  slots?: unknown[];
  writeScopes?: string[];
  validationGates?: string[];
}

export interface EditableDesignModel {
  schemaVersion: string;
  runId?: string;
  surfaceId?: string;
  generatedAt?: string;
  nodes?: EditableNode[];
}

export interface VisibleControl {
  id: string;
  label: string;
  category: string;
  controlType: string;
  valueType?: string;
  description?: string;
  diagnosticsHidden: boolean;
}

export interface VisibleControlGroup {
  nodeId: string;
  label: string;
  controlCount: number;
  categories: string[];
  controls: VisibleControl[];
}

export interface QueueRequest {
  schemaVersion?: string;
  id: string;
  createdAt?: string;
  surfaceId?: string;
  status?: string;
  requestText?: string;
  targetNodeIds?: string[];
  targetPropertyIds?: string[];
  targetOverlayIds?: string[];
  targetOverlaySelectors?: string[];
  gapClassification?: string[];
  notes?: string;
}

export interface QueueTask {
  schemaVersion?: string;
  id: string;
  requestId?: string;
  taskKind?: string;
  status?: string;
  targetNodeId?: string;
  targetPropertyIds?: string[];
  targetOverlayIds?: string[];
  targetOverlaySelectors?: string[];
  writeScope?: string[];
  parallelSafety?: string;
  inputs?: string[];
  expectedOutputs?: string[];
}

export interface QueueBatch {
  schemaVersion?: string;
  id: string;
  status?: string;
  mode?: string;
  batchKind?: string;
  taskIds?: string[];
  reason?: string;
  conflictReasons?: string[];
  validationRequired?: boolean;
}

export interface QueueSnapshot {
  schemaVersion: string;
  id?: string;
  runId?: string;
  sourceSmokeId?: string;
  url?: string;
  generatedAt?: string;
  snapshot?: {
    requests?: QueueRequest[];
    tasks?: QueueTask[];
    batches?: QueueBatch[];
  };
  assertions?: Record<string, boolean>;
}

export interface SourceApplyWorkPackets {
  schemaVersion: string;
  id?: string;
  runId?: string;
  approvalStatus?: string;
  packets?: Array<{
    id: string;
    taskId?: string;
    status?: string;
    targetNodeId?: string;
    targetPropertyIds?: string[];
    sourceOperations?: unknown[];
  }>;
}

export interface SourcePatchPlan {
  schemaVersion: string;
  id: string;
  nodeId?: string;
  acceptedPreviewPatchIds?: string[];
  writeScopes?: string[];
  status?: string;
  cssVariableOperations?: Array<{
    variable?: string;
    value?: string;
    targetFile?: string;
  }>;
  validationGates?: string[];
}

export interface SourcePlanSummary {
  sourcePlanId: string;
  status?: string;
  acceptedPreviewCount: number;
  writeScopeCount: number;
  operationCount: number;
  approvalStatus?: string;
  approvedModes: string[];
  readinessRecommendation?: string;
  destructiveApplyAllowed?: boolean;
  destructiveRevertAllowed?: boolean;
  dynamicDataPolicy: 'preserve-runtime-values';
  sourceApplyWorkPacketCount: number;
  writeScopes: string[];
  operations?: SourcePatchPlan['cssVariableOperations'];
  artifacts: Record<string, string>;
}

export type SourceCandidateStatus = 'candidate' | 'blocked' | 'approval-required';

export interface SourcePatchCandidate {
  id: string;
  nodeId: string;
  targetSelector: string;
  operationKind: string;
  property?: string;
  value?: string;
  targetFile?: string;
  sourceAdapter?: string;
  tokenPath?: string;
  editStrategy?: string;
  layoutContextSummary?: string;
  editPatchIntent?: {
    schemaVersion: 'design-editor/edit-operation-source-intent/v1';
    candidateId: string;
    family: 'css-layout' | 'jsx-text' | 'jsx-asset' | 'jsx-icon' | 'jsx-component' | 'jsx-structure' | 'preview-only';
    strategy?: string;
    targetFile?: string;
    targetSelector: string;
    exactPatchRequired: true;
    sourceApplyAllowed: false;
    writesSource: false;
    requiredApproval: 'responsive-source-contract' | 'coordinator-structural-review' | 'runtime-data-review';
    sourcePatchBoundary: string;
  };
  guardrailLevel: 'safe-css-variable' | 'token-reference' | 'responsive-layout-review' | 'structural-review' | 'blocked';
  guardrailChecks: string[];
  sourceRisk: 'low' | 'medium' | 'high';
  status: SourceCandidateStatus;
  sourceApplyAllowed: false;
  reason: string;
}

export interface SourceCandidateExport {
  schemaVersion: 'design-editor/source-candidates/v1';
  id: string;
  appId: string;
  runId: string;
  generatedAt: string;
  sourceApplyAllowed: false;
  candidates: SourcePatchCandidate[];
  summary: {
    total: number;
    approvalRequired: number;
    blocked: number;
  };
  notes: string[];
}

export interface ExportSourceCandidatesInput {
  candidates: SourcePatchCandidate[];
  notes?: string;
}

export type SourceCandidatePlanAction = 'propose-source-operation' | 'needs-source-mapping' | 'blocked';

export interface SourceCandidatePlanOperation {
  candidateId: string;
  nodeId: string;
  targetSelector: string;
  operationKind: string;
  property?: string;
  value?: string;
  targetFile?: string;
  sourceAdapter?: string;
  tokenPath?: string;
  editStrategy?: string;
  layoutContextSummary?: string;
  editPatchIntent?: SourcePatchCandidate['editPatchIntent'];
  guardrailLevel: 'safe-css-variable' | 'token-reference' | 'responsive-layout-review' | 'structural-review' | 'blocked';
  guardrailChecks: string[];
  sourceRisk: 'low' | 'medium' | 'high';
  status: SourceCandidateStatus;
  planAction: SourceCandidatePlanAction;
  approvalRequired: boolean;
  sourceApplyAllowed: false;
  reason: string;
}

export interface SourceCandidatePlanExport {
  schemaVersion: 'design-editor/source-candidate-plan/v1';
  id: string;
  appId: string;
  runId: string;
  generatedAt: string;
  sourceApplyAllowed: false;
  acceptedPreviewPatchIds: string[];
  writeScopes: string[];
  operations: SourceCandidatePlanOperation[];
  summary: {
    candidateCount: number;
    operationCount: number;
    approvalRequired: number;
    blocked: number;
    writeScopeCount: number;
    acceptedPreviewCount: number;
  };
  notes: string[];
}

export interface ExportSourceCandidatePlanInput {
  candidates: SourcePatchCandidate[];
  acceptedPreviewPatchIds?: string[];
  notes?: string;
}

export interface SourceCandidateWorkOperation {
  variable: string;
  value: string;
  targetFile: string;
  tokenPath?: string;
}

export interface SourceCandidateWorkPacket {
  schemaVersion: 'design-editor/source-candidate-work-packet/v1';
  id: string;
  sourceCandidatePlanId: string;
  sourceApprovalId: string;
  status: 'ready-for-approval' | 'blocked-source-mapping' | 'blocked-pending-approval' | 'blocked-no-source-operations';
  targetNodeId: string;
  candidateOperationIds: string[];
  writeScopes: string[];
  sourceAdapter: string;
  requiredApprovalModes: Array<'apply' | 'revert'>;
  sourceApplyAllowed: false;
  sourceOperations: SourceCandidateWorkOperation[];
  validationGates: string[];
  dynamicDataPolicy: 'preserve-runtime-values';
  notes: string[];
}

export interface SourceCandidateWorkPacketExport {
  schemaVersion: 'design-editor/source-candidate-work-packets/v1';
  id: string;
  appId: string;
  runId: string;
  generatedAt: string;
  sourceCandidatePlanId: string;
  sourceApprovalId: string;
  approvalStatus: string;
  sourceApplyAllowed: false;
  packets: SourceCandidateWorkPacket[];
  assertions: {
    allPacketsReferenceCandidatePlan: boolean;
    allPacketsReferenceApproval: boolean;
    allPacketsPreserveDynamicData: boolean;
    unsafeMappingsRemainBlocked: boolean;
    sourceApplyRemainsApprovalGated: boolean;
  };
  summary: {
    packetCount: number;
    readyForApproval: number;
    blockedSourceMapping: number;
    blockedPendingApproval: number;
    sourceOperationCount: number;
  };
  notes: string[];
}

export interface ExportSourceCandidateWorkPacketsInput {
  notes?: string;
}

export interface SourceCandidateMergeProposalPacket {
  sourceCandidateWorkPacketId: string;
  targetNodeId: string;
  sourceAdapter: string;
  writeScopes: string[];
  sourceOperations: SourceCandidateWorkOperation[];
  requiredApprovalModes: Array<'apply' | 'revert'>;
  dynamicDataPolicy: 'preserve-runtime-values';
}

export interface SourceCandidateMergeProposalExcludedPacket {
  sourceCandidateWorkPacketId: string;
  targetNodeId: string;
  status: SourceCandidateWorkPacket['status'];
  candidateOperationIds: string[];
  reason: string;
}

export interface SourceCandidateMergeProposalExport {
  schemaVersion: 'design-editor/source-candidate-merge-proposal/v1';
  id: string;
  appId: string;
  runId: string;
  generatedAt: string;
  sourceCandidateWorkPacketsId: string;
  sourceApplyWorkPacketsId: string;
  sourceApprovalId: string;
  proposalStatus: 'draft' | 'blocked';
  sourceApplyAllowed: false;
  writesSource: false;
  mergePackets: SourceCandidateMergeProposalPacket[];
  excludedPackets: SourceCandidateMergeProposalExcludedPacket[];
  summary: {
    readyPacketCount: number;
    excludedPacketCount: number;
    sourceOperationCount: number;
    targetWriteScopeCount: number;
  };
  assertions: {
    proposalDoesNotWriteSource: boolean;
    proposalDoesNotMutateSourceApplyWorkPackets: boolean;
    onlyReadyPacketsProposed: boolean;
    blockedPacketsExcluded: boolean;
    allProposedPacketsPreserveDynamicData: boolean;
    sourceApplyRemainsApprovalGated: boolean;
  };
  notes: string[];
}

export interface ExportSourceCandidateMergeProposalInput {
  notes?: string;
}

export interface SourceCandidateMergeApproval {
  schemaVersion: 'design-editor/source-candidate-merge-approval/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceCandidateMergeProposalId: string;
  sourceCandidateWorkPacketsId: string;
  sourceApplyWorkPacketsId: string;
  sourceApprovalId: string;
  decisionId: 'keep-pending' | 'approve-merge' | 'reject' | 'block';
  status: 'pending' | 'approved' | 'rejected' | 'blocked';
  approvedMergePacketIds: string[];
  excludedPacketIds: string[];
  reviewer: string;
  requiresExplicitApply: boolean;
  writesSource: boolean;
  writesSourceApplyWorkPackets: boolean;
  assertions: {
    referencesMergeProposal: boolean;
    referencesSourceApplyWorkPackets: boolean;
    approvalDoesNotWriteSource: boolean;
    approvalDoesNotMutateSourceApplyWorkPackets: boolean;
    blockedPacketsExcluded: boolean;
    onlyReadyPacketsApproved: boolean;
    explicitApplyRequired: boolean;
    dynamicDataPreserved: boolean;
  };
  notes: string[];
}

export interface SourceCandidateMergeApplyReportPacket {
  sourceCandidateWorkPacketId: string;
  proposedSourceApplyPacketId: string;
  targetNodeId: string;
  writeScopes: string[];
  sourceAdapter: string;
  sourceOperations: SourceCandidateWorkOperation[];
  operationCount: number;
}

export interface SourceCandidateMergeApplyReport {
  schemaVersion: 'design-editor/source-candidate-merge-apply-report/v1';
  id: string;
  appId: string;
  runId: string;
  generatedAt: string;
  sourceCandidateMergeProposalId: string;
  sourceCandidateWorkPacketsId: string;
  sourceApplyWorkPacketsId: string;
  sourceApprovalId: string;
  mode: 'dry-run';
  status: 'pass' | 'blocked';
  writeTarget: string;
  sourceApplyAllowed: false;
  writesSource: false;
  wouldMutateSourceApplyWorkPackets: boolean;
  wroteSourceApplyWorkPackets: false;
  mergePacketCount: number;
  excludedPacketCount: number;
  sourceOperationCount: number;
  proposedPackets: SourceCandidateMergeApplyReportPacket[];
  excludedPackets: SourceCandidateMergeProposalExcludedPacket[];
  assertions: {
    referencesMergeProposal: boolean;
    dryRunDoesNotMutateSourceApplyWorkPackets: boolean;
    dryRunDoesNotWriteSource: boolean;
    onlyReadyPacketsBecomeProposedPackets: boolean;
    blockedPacketsRemainExcluded: boolean;
    dynamicDataPreserved: boolean;
    explicitCoordinatorApplyStillRequired: boolean;
  };
  notes: string[];
}

export interface ExportSourceCandidateMergeApplyReportInput {
  notes?: string;
}

export interface ValidationCheckSummary {
  id: string;
  status: string;
  evidence?: string;
}

export interface ValidationRunState {
  validationStatus?: string;
  checkCount: number;
  passedCheckCount: number;
  blockedCheckCount: number;
  failedCheckCount: number;
  checks: ValidationCheckSummary[];
  schemaValidationStatus?: string;
  schemaArtifactCount?: number;
  schemaFailedCount?: number;
  runManifestStatus?: string;
  completionStatus?: string;
  nextActionStatus?: string;
  visualAuditStatus?: string;
  scoreDeltaStatus?: string;
  artifacts: Record<string, string>;
}

export interface PreviewPatchOperation {
  kind: 'css-variable' | 'class-toggle' | 'inline-style' | 'attribute' | 'text-content';
  name: string;
  value: string;
}

export interface PreviewPatch {
  schemaVersion: 'preview-patch/v1';
  id: string;
  taskId: string;
  targetSelector: string;
  operations: PreviewPatchOperation[];
  reversible: boolean;
  notes?: string;
}

export type PreviewReviewStatus = 'accepted' | 'pending-review' | 'rejected';
export type PreviewReviewSourceApplyStatus = 'planned-pending-approval' | 'ready-for-apply' | 'not-selected' | 'rejected';

export interface PreviewReviewDecision {
  previewPatchId: string;
  taskId: string;
  nodeId: string;
  targetSelector: string;
  reviewStatus: PreviewReviewStatus;
  sourceApplyStatus: PreviewReviewSourceApplyStatus;
  sourcePatchPlanIncluded: boolean;
  reversible: boolean;
  operationCount: number;
  dynamicDataPolicy: 'preserve-runtime-values';
  notes: string;
}

export interface PreviewReviewReport {
  schemaVersion: 'preview-review-report/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourcePatchPlanId: string;
  sourceApprovalId: string;
  sourceApprovalStatus: string;
  summary: {
    previewCount: number;
    acceptedCount: number;
    pendingCount: number;
    rejectedCount: number;
    reversibleCount: number;
    sourcePlannedCount: number;
    sourceApplyBlockedCount: number;
  };
  previewDecisions: PreviewReviewDecision[];
  assertions: {
    allPreviewPatchesReviewed: boolean;
    allAcceptedPreviewsReferenceSourcePlan: boolean;
    allSourcePlanAcceptedPreviewsReviewed: boolean;
    allPreviewPatchesReversible: boolean;
    sourceApplyRemainsApprovalGated: boolean;
    dynamicDataPreserved: boolean;
  };
  notes: string[];
}

export interface PreviewSummary {
  patchCount: number;
  reviewSummary: PreviewReviewReport['summary'];
  patches: Array<{
    id: string;
    taskId: string;
    targetSelector: string;
    operationCount: number;
    reversible: boolean;
    notes?: string;
  }>;
  decisions: PreviewReviewDecision[];
  assertions: PreviewReviewReport['assertions'];
}

export interface QueueSummary {
  requestCount: number;
  taskCount: number;
  batchCount: number;
  sourcePacketCount: number;
  approvalStatus?: string;
  requests: Array<{
    id: string;
    status?: string;
    text?: string;
    targetNodeIds: string[];
    targetPropertyIds: string[];
    targetOverlayIds: string[];
    notes?: string;
  }>;
  tasks: Array<{
    id: string;
    requestId?: string;
    status?: string;
    targetNodeId?: string;
    targetPropertyIds: string[];
    targetOverlayIds: string[];
    targetOverlaySelectors: string[];
    writeScope: string[];
    parallelSafety?: string;
  }>;
  batches: Array<{
    id: string;
    status?: string;
    mode?: string;
    batchKind?: string;
    taskIds: string[];
    reason?: string;
    conflictReasons: string[];
    validationRequired?: boolean;
  }>;
  sourcePackets: Array<{
    id: string;
    taskId?: string;
    status?: string;
    targetNodeId?: string;
    targetPropertyIds: string[];
    sourceOperationCount: number;
  }>;
  assertions: Record<string, boolean>;
}

export interface BatchConflict {
  writeScope: string;
  taskIds: string[];
  requestIds: string[];
  conflict: boolean;
}

export interface BatchPlanSummary {
  requestIds: string[];
  taskCount: number;
  serialTaskCount: number;
  parallelTaskCount: number;
  blockedTaskCount: number;
  batchCount: number;
  batches: QueueSummary['batches'];
  conflictMatrix: BatchConflict[];
  validationRequired: boolean;
  sourceApplyAllowed: false;
  notes: string[];
}

export interface DesignEditorAdapterContext {
  ctx: RuntimeContext;
  workspaceRoot?: string;
  runId?: string;
}

export interface EnqueueDesignRequestInput {
  requestText: string;
  targetNodeIds: string[];
  targetPropertyIds?: string[];
  targetOverlayIds?: string[];
  targetOverlaySelectors?: string[];
  notes?: string;
}

export type AiDesignVariantStatus = 'generated' | 'previewed' | 'accepted' | 'discarded';

export interface AiDesignVariant {
  id: string;
  requestId: string;
  title: string;
  summary: string;
  targetNodeId: string;
  targetSelector: string;
  operations: PreviewPatchOperation[];
  status: AiDesignVariantStatus;
  source: 'local-design-rules' | 'provider';
  sourceApplyAllowed: false;
  approvalRequired: true;
  preservesRuntimeData: true;
  createdAt: string;
}

export interface AiDesignVariantArtifact {
  schemaVersion: 'design-editor/ai-design-variants/v1';
  appId: string;
  runId: string;
  generatedAt: string;
  requests: Array<QueueRequest & { source?: 'tools-design-editor' | 'mcp' }>;
  variants: AiDesignVariant[];
  notes: string[];
}

export interface EnqueueAiDesignRequestInput extends EnqueueDesignRequestInput {
  selectedTargetLabel?: string;
}

export interface AiDesignVariantRequestInput {
  requestId: string;
  variantId?: string;
  notes?: string;
}

export interface AiDesignVariantSummary {
  requestCount: number;
  variantCount: number;
  requests: Array<QueueRequest & { source?: 'tools-design-editor' | 'mcp' }>;
  variants: AiDesignVariant[];
  sourceApplyAllowed: false;
  notes: string[];
}

export interface CreatePreviewPatchInput {
  taskId: string;
  targetSelector: string;
  operations: PreviewPatchOperation[];
  notes?: string;
}

export interface ReviewPreviewInput {
  previewPatchId: string;
  reviewStatus: PreviewReviewStatus;
  sourcePatchPlanIncluded?: boolean;
  notes?: string;
}

export interface PlanBatchInput {
  requestIds?: string[];
}

export interface DesignEditorAppAdapter {
  appId: string;
  label: string;
  defaultRunId: string;
  artifactRoot: string;
  capabilities: DesignEditorCapability[];
  resolveWorkspaceRoot(context: DesignEditorAdapterContext): Promise<string>;
  getAppSummary(context: DesignEditorAdapterContext): Promise<Record<string, unknown>>;
  getEditableModel(context: DesignEditorAdapterContext): Promise<EditableDesignModel>;
  getVisibleControlGroups(context: DesignEditorAdapterContext): Promise<VisibleControlGroup[]>;
  getQueueSummary(context: DesignEditorAdapterContext): Promise<QueueSummary>;
  enqueueRequest?(context: DesignEditorAdapterContext, input: EnqueueDesignRequestInput): Promise<QueueSummary>;
  enqueueAiDesignRequest?(context: DesignEditorAdapterContext, input: EnqueueAiDesignRequestInput): Promise<AiDesignVariantSummary>;
  generateDesignVariants?(context: DesignEditorAdapterContext, input: AiDesignVariantRequestInput): Promise<AiDesignVariantSummary>;
  previewDesignVariant?(context: DesignEditorAdapterContext, input: AiDesignVariantRequestInput): Promise<AiDesignVariantSummary>;
  acceptDesignVariant?(context: DesignEditorAdapterContext, input: AiDesignVariantRequestInput): Promise<AiDesignVariantSummary>;
  discardDesignVariant?(context: DesignEditorAdapterContext, input: AiDesignVariantRequestInput): Promise<AiDesignVariantSummary>;
  planBatch?(context: DesignEditorAdapterContext, input?: PlanBatchInput): Promise<BatchPlanSummary>;
  getPreviewSummary?(context: DesignEditorAdapterContext): Promise<PreviewSummary>;
  createPreviewPatch?(context: DesignEditorAdapterContext, input: CreatePreviewPatchInput): Promise<PreviewSummary>;
  reviewPreview?(context: DesignEditorAdapterContext, input: ReviewPreviewInput): Promise<PreviewSummary>;
  exportSourceCandidates?(context: DesignEditorAdapterContext, input: ExportSourceCandidatesInput): Promise<SourceCandidateExport>;
  exportSourceCandidatePlan?(context: DesignEditorAdapterContext, input: ExportSourceCandidatePlanInput): Promise<SourceCandidatePlanExport>;
  exportSourceCandidateWorkPackets?(context: DesignEditorAdapterContext, input?: ExportSourceCandidateWorkPacketsInput): Promise<SourceCandidateWorkPacketExport>;
  exportSourceCandidateMergeProposal?(context: DesignEditorAdapterContext, input?: ExportSourceCandidateMergeProposalInput): Promise<SourceCandidateMergeProposalExport>;
  exportSourceCandidateMergeApplyReport?(context: DesignEditorAdapterContext, input?: ExportSourceCandidateMergeApplyReportInput): Promise<SourceCandidateMergeApplyReport>;
  getSourcePlanSummary?(context: DesignEditorAdapterContext, input?: { includeOperations?: boolean }): Promise<SourcePlanSummary>;
  getValidationState?(context: DesignEditorAdapterContext): Promise<ValidationRunState>;
  getNextActionState(context: DesignEditorAdapterContext): Promise<Record<string, unknown>>;
}

export function pathWithin(root: string, target: string): boolean {
  const rel = relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

export async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function resolveDesignEditorWorkspaceRoot(ctx: RuntimeContext, workspaceRoot?: string): Promise<string> {
  const candidates = [
    workspaceRoot,
    ...ctx.env.workspaceRoots,
    process.cwd(),
  ].filter((entry): entry is string => Boolean(entry));

  for (const candidate of candidates) {
    const resolved = resolve(candidate);
    if (await exists(resolve(resolved, DESIGN_EDITOR_ARTIFACT_ROOT))) {
      return resolved;
    }
  }

  throw new Error(
    `design editor artifact root을 찾을 수 없습니다. workspaceRoot 또는 COLLAB_WORKSPACE_ROOTS에 ${DESIGN_EDITOR_ARTIFACT_ROOT}가 포함된 저장소를 지정하세요.`,
  );
}

export function resolveDesignEditorRunArtifact(workspaceRoot: string, runId: string, filename: string): string {
  const runDir = resolve(workspaceRoot, DESIGN_EDITOR_ARTIFACT_ROOT, 'runs', runId);
  const target = resolve(runDir, filename);
  if (!pathWithin(resolve(workspaceRoot), target)) {
    throw new Error(`artifact path가 workspace root 밖에 있습니다: ${filename}`);
  }
  return target;
}

export async function readDesignEditorArtifact<T>(workspaceRoot: string, runId: string, filename: string): Promise<T> {
  return JSON.parse(await readFile(resolveDesignEditorRunArtifact(workspaceRoot, runId, filename), 'utf8')) as T;
}

export async function writeDesignEditorArtifact(workspaceRoot: string, runId: string, filename: string, value: unknown): Promise<void> {
  await writeFile(resolveDesignEditorRunArtifact(workspaceRoot, runId, filename), `${JSON.stringify(value, null, 2)}\n`);
}
