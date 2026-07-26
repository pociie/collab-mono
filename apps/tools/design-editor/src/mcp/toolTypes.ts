export interface CollabToolPayload<T = unknown> {
  ok: boolean;
  summary: string;
  data?: T;
  nextActions?: string[];
}

export interface BridgeResponse<T = unknown> {
  ok: boolean;
  tool: string;
  payload: CollabToolPayload<T>;
  rawResult?: unknown;
}

export interface DesignEditorAppSummary {
  appId: string;
  label?: string;
  runId?: string;
  artifactRoot?: string;
  workspaceRoot?: string;
  nodeCount?: number;
  capabilities?: string[];
}

export interface EditableControl {
  id: string;
  label: string;
  category: string;
  controlType: string;
  valueType?: string;
  description?: string;
  diagnosticsHidden?: boolean;
}

export interface VisibleControlGroup {
  nodeId: string;
  label: string;
  controlCount: number;
  categories: string[];
  controls: EditableControl[];
}

export interface EditableModelData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  nodeCount: number;
  visibleControlGroups: VisibleControlGroup[];
}

export interface QueueData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  queue: {
    requestCount: number;
    taskCount: number;
    batchCount: number;
    sourcePacketCount?: number;
    requests?: Array<{
      id: string;
      status?: string;
      text?: string;
      requestText?: string;
      targetNodeIds?: string[];
      targetPropertyIds?: string[];
      notes?: string;
    }>;
    tasks?: Array<{
      id: string;
      requestId?: string;
      status?: string;
      targetNodeId?: string;
      targetPropertyIds?: string[];
      parallelSafety?: string;
    }>;
    batches?: Array<{ id: string; mode?: string; status?: string; taskIds?: string[] }>;
  };
}

export type AiDesignVariantStatus = 'generated' | 'previewed' | 'accepted' | 'discarded';

export interface AiDesignVariant {
  id: string;
  requestId: string;
  title: string;
  summary: string;
  targetNodeId: string;
  targetSelector: string;
  operations: Array<{
    kind: 'css-variable' | 'class-toggle' | 'inline-style' | 'attribute' | 'text-content';
    name: string;
    value: string;
  }>;
  status: AiDesignVariantStatus;
  source: 'local-design-rules' | 'provider';
  sourceApplyAllowed: false;
  approvalRequired: true;
  preservesRuntimeData: true;
  createdAt: string;
}

export interface AiDesignVariantData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  aiDesign: {
    requestCount: number;
    variantCount: number;
    requests: Array<{
      id: string;
      status?: string;
      requestText?: string;
      targetNodeIds?: string[];
      targetPropertyIds?: string[];
    }>;
    variants: AiDesignVariant[];
    sourceApplyAllowed: false;
    notes: string[];
  };
  sourceArtifacts?: Record<string, string | null>;
  sourceApply?: {
    applied: boolean;
    approvalRequired?: boolean;
  };
}

export interface BatchPlanData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  batchPlan: {
    requestIds: string[];
    taskCount: number;
    serialTaskCount: number;
    parallelTaskCount: number;
    blockedTaskCount: number;
    batchCount: number;
    validationRequired: boolean;
    sourceApplyAllowed: false;
    notes?: string[];
    conflictMatrix?: Array<{
      writeScope: string;
      taskIds: string[];
      requestIds: string[];
      conflict: boolean;
    }>;
  };
  sourceApply?: {
    applied: boolean;
    allowed: boolean;
  };
}

export interface PreviewData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  preview: {
    patchCount: number;
    reviewSummary: {
      previewCount: number;
      acceptedCount: number;
      pendingCount: number;
      rejectedCount: number;
      reversibleCount: number;
      sourcePlannedCount: number;
      sourceApplyBlockedCount: number;
    };
    patches: Array<{
      id: string;
      taskId: string;
      targetSelector: string;
      operationCount: number;
      reversible: boolean;
      notes?: string;
    }>;
    decisions: Array<{
      previewPatchId: string;
      taskId: string;
      nodeId: string;
      targetSelector: string;
      reviewStatus: 'accepted' | 'pending-review' | 'rejected';
      sourceApplyStatus: string;
      sourcePatchPlanIncluded: boolean;
      reversible: boolean;
      operationCount: number;
      notes: string;
    }>;
    assertions?: Record<string, boolean>;
  };
  sourceArtifacts?: Record<string, string | null>;
}

export interface ValidationData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  validation: {
    validationStatus?: string;
    checkCount: number;
    passedCheckCount: number;
    failedCheckCount: number;
    blockedCheckCount: number;
    schemaFailedCount?: number;
    schemaArtifactCount?: number;
    completionStatus?: string;
    nextActionStatus?: string;
    checks?: Array<{ id: string; status: string; evidence?: string }>;
  };
}

export interface SourcePlanData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  sourcePlan: {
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
    operations?: Array<{ variable?: string; value?: string; targetFile?: string }>;
    artifacts: Record<string, string>;
  };
  sourceApply: {
    applied: false;
    approvalStatus?: string;
    destructiveApplyAllowed?: boolean;
    destructiveRevertAllowed?: boolean;
  };
}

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
    family:
      | 'css-layout'
      | 'jsx-text'
      | 'jsx-asset'
      | 'jsx-icon'
      | 'jsx-component'
      | 'jsx-structure'
      | 'preview-only';
    strategy?: string;
    targetFile?: string;
    targetSelector: string;
    exactPatchRequired: true;
    sourceApplyAllowed: false;
    writesSource: false;
    requiredApproval:
      | 'responsive-source-contract'
      | 'coordinator-structural-review'
      | 'runtime-data-review';
    sourcePatchBoundary: string;
  };
  guardrailLevel:
    | 'safe-css-variable'
    | 'token-reference'
    | 'responsive-layout-review'
    | 'structural-review'
    | 'blocked';
  guardrailChecks: string[];
  sourceRisk: 'low' | 'medium' | 'high';
  status: 'candidate' | 'blocked' | 'approval-required';
  sourceApplyAllowed: false;
  reason: string;
}

export interface SourceCandidateExportData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  sourceCandidates: {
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
  };
  sourceApply: {
    applied: false;
    allowed: false;
    approvalRequired: true;
  };
  sourceArtifacts: {
    sourceCandidates: string;
  };
}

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
  guardrailLevel:
    | 'safe-css-variable'
    | 'token-reference'
    | 'responsive-layout-review'
    | 'structural-review'
    | 'blocked';
  guardrailChecks: string[];
  sourceRisk: 'low' | 'medium' | 'high';
  status: 'candidate' | 'blocked' | 'approval-required';
  planAction: 'propose-source-operation' | 'needs-source-mapping' | 'blocked';
  approvalRequired: boolean;
  sourceApplyAllowed: false;
  reason: string;
}

export interface SourceCandidatePlanExportData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  sourceCandidatePlan: {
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
  };
  sourceApply: {
    applied: false;
    allowed: false;
    approvalRequired: true;
  };
  sourceArtifacts: {
    sourceCandidatePlan: string;
  };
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
  status:
    | 'ready-for-approval'
    | 'blocked-source-mapping'
    | 'blocked-pending-approval'
    | 'blocked-no-source-operations';
  targetNodeId: string;
  candidateOperationIds: string[];
  writeScopes: string[];
  sourceAdapter: string;
  requiredApprovalModes: Array<'apply' | 'revert'>;
  sourceOperations: SourceCandidateWorkOperation[];
  validationGates: string[];
  dynamicDataPolicy: 'preserve-runtime-values';
  notes: string[];
}

export interface SourceCandidateWorkPacketExportData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  sourceCandidateWorkPackets: {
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
  };
  sourceApply: {
    applied: false;
    allowed: false;
    approvalRequired: true;
  };
  sourceArtifacts: {
    sourceCandidateWorkPackets: string;
  };
}

export interface SourceCandidateMergeProposalData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  sourceCandidateMergeProposal: {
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
    mergePackets: Array<{
      sourceCandidateWorkPacketId: string;
      targetNodeId: string;
      sourceAdapter: string;
      writeScopes: string[];
      sourceOperations: SourceCandidateWorkOperation[];
      requiredApprovalModes: Array<'apply' | 'revert'>;
      dynamicDataPolicy: 'preserve-runtime-values';
    }>;
    excludedPackets: Array<{
      sourceCandidateWorkPacketId: string;
      targetNodeId: string;
      status: SourceCandidateWorkPacket['status'];
      candidateOperationIds: string[];
      reason: string;
    }>;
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
  };
  sourceApply: {
    applied: false;
    allowed: false;
    approvalRequired: true;
  };
  sourceArtifacts: {
    sourceCandidateMergeProposal: string;
  };
}

export interface SourceCandidateMergeApplyReportData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  sourceCandidateMergeApplyReport: {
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
    proposedPackets: Array<{
      sourceCandidateWorkPacketId: string;
      proposedSourceApplyPacketId: string;
      targetNodeId: string;
      writeScopes: string[];
      sourceAdapter: string;
      sourceOperations: SourceCandidateWorkOperation[];
      operationCount: number;
    }>;
    excludedPackets: SourceCandidateMergeProposalData['sourceCandidateMergeProposal']['excludedPackets'];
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
  };
  sourceApply: {
    applied: false;
    allowed: false;
    approvalRequired: true;
  };
  sourceArtifacts: {
    sourceCandidateMergeApplyReport: string;
  };
}

export interface NextActionData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  nextActions?: {
    status?: string;
    currentGateSummary?: Record<string, string>;
    actions?: Array<{
      id: string;
      priority?: number;
      status?: string;
      owner?: string;
      summary?: string;
      reason?: string;
      evidence?: string[];
      allowedCommands?: string[];
      blockedCommands?: string[];
    }>;
  };
  completion?: {
    status?: string;
    summary?: {
      totalCriteria?: number;
      achievedCount?: number;
      pendingCount?: number;
      blockedCount?: number;
    };
  };
  postApproval?: Record<string, unknown>;
  sourceArtifacts?: Record<string, string>;
}

export interface DesignEditorSnapshot {
  apps: DesignEditorAppSummary[];
  model: EditableModelData | null;
  queue: QueueData | null;
  preview: PreviewData | null;
  sourcePlan: SourcePlanData | null;
  nextActions: NextActionData | null;
  validation: ValidationData | null;
}
