import type {
  DesignConceptFollowUpContext,
  DesignConceptCountPlan,
  DesignConceptGenerationPlan,
  DesignDirectionPlan,
  DesignIdeationBrief,
  DesignImageConcept,
} from '../ideation/designIdeationModel';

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
      conversationRef?: {
        threadId: string;
        turnId: string;
        turnRevision: number;
      };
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
  directionId?: string;
  directionFamily?: 'conservative' | 'core' | 'divergent' | 'experimental';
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
  validation?: {
    profileVersion: 'design-editor/provider-control-safety/v1';
    targetNodeId: string;
    targetSelector: string;
    controlIds: string[];
  };
}

export type DesignConceptGenerationTransportState =
  | 'planned'
  | 'generating'
  | 'partial'
  | 'completed'
  | 'unavailable'
  | 'blocked'
  | 'failed'
  | 'cancelled';

export interface DesignConceptGenerationChannelsTransport {
  executable: {
    state: DesignConceptGenerationTransportState;
    reason?: string;
  };
  image: {
    state: DesignConceptGenerationTransportState;
    reason?: string;
  };
}

export interface DesignImageGenerationCancellationData {
  cancellation: {
    operationId: string;
    status: 'requested' | 'already-terminal' | 'not-active';
    state?:
      | 'queued'
      | 'generating'
      | 'partial'
      | 'completed'
      | 'failed'
      | 'cancelled'
      | 'unavailable';
    reason?: string;
  };
}

export interface DesignImageGenerationMetricsTransport {
  initialCandidateCount: number;
  regeneratedCandidateCount: number;
  regenerationRounds: number;
  providerCandidateDispatchCount: number;
  qualityCriticProviderStartCount?: number;
  qualityEvaluatedCandidateCount?: number;
  qualityRejectedCandidateCount?: number;
  qualityCritiqueFailureCount?: number;
}

export interface DesignImageCancellationEvidenceTransport {
  reason: string;
  requestedAt: string;
  origin: 'user' | 'timeout' | 'provider' | 'runtime-recovery';
  runtimeAbortObserved: boolean;
  providerCompletion:
    | 'not-dispatched'
    | 'completed-before-cancel'
    | 'uncertain-after-abort'
    | 'uncertain-after-runtime-loss';
  settlement: 'not-authorized' | 'released' | 'settled-observed-units';
}

export interface DesignConceptSetTransport {
  id: string;
  requestId: string;
  idempotencyKey: string;
  planFingerprint: string;
  followUp?: DesignConceptFollowUpContext;
  conversationRef?: {
    threadId: string;
    turnId: string;
    turnRevision: number;
  };
  targetSnapshot?: {
    nodeId: string;
    selector: string;
    targetId?: string;
    targetKind?: string;
    label?: string;
    propertyIds: string[];
  };
  brief: DesignIdeationBrief | null;
  directions: DesignDirectionPlan[];
  countPlan: DesignConceptCountPlan | null;
  generationPlan?: DesignConceptGenerationPlan;
  generationState: DesignConceptGenerationTransportState;
  generationReason?: string;
  generationChannels?: DesignConceptGenerationChannelsTransport;
  imageOperationRef?: {
    operationId: string;
    operationRevision: number;
    state:
      | 'queued'
      | 'generating'
      | 'partial'
      | 'completed'
      | 'failed'
      | 'cancelled'
      | 'unavailable';
    retryOfOperationId?: string;
    cancellation?: DesignImageCancellationEvidenceTransport;
    generationMetrics?: DesignImageGenerationMetricsTransport;
    governance?: {
      status: 'authorized' | 'settled' | 'released';
      currency: string;
      authorizedMinorUnits: number;
      consumedGeneratorUnits: number;
      consumedCriticUnits: number;
      settledMinorUnits: number;
    };
  };
  executableVariantIds: string[];
  imageConcepts: DesignImageConcept[];
  createdAt: string;
  updatedAt: string;
}

export interface DesignConceptSetSummary {
  revision: number;
  setCount: number;
  sets: DesignConceptSetTransport[];
  notes: string[];
  providerDiagnostics?: DesignImageProviderDiagnostics;
}

export interface DesignImageProviderDiagnostics {
  schemaVersion: 'design-editor/image-provider-diagnostics/v1';
  generatedAt: string;
  aggregateReadiness: 'disabled' | 'incomplete' | 'ready' | 'denied';
  generator: DesignImageProviderReadiness;
  critic: DesignImageProviderReadiness;
  governance: {
    readiness: 'ready' | 'incomplete' | 'ledger-mismatch';
    maxCostMinor?: number;
    generatorQuotaUnits?: number;
    criticQuotaUnits?: number;
    reservedMinorUnits?: number;
    settledMinorUnits?: number;
    reservedGeneratorUnits?: number;
    consumedGeneratorUnits?: number;
    reservedCriticUnits?: number;
    consumedCriticUnits?: number;
  };
  redaction: {
    credentialValuesExposed: false;
    environmentDumpExposed: false;
    authorizationHeadersExposed: false;
  };
}

export interface DesignImageProviderReadiness {
  readiness: 'disabled' | 'incomplete' | 'ready';
  code:
    | 'provider-not-selected'
    | 'credential-missing'
    | 'model-missing'
    | 'quote-missing'
    | 'quota-missing'
    | 'ready';
  providerId?: string;
  modelId?: string;
  credential: 'configured' | 'missing';
  unit: 'generator-candidate' | 'vision-critic-evaluation';
  currency?: string;
  unitCostMinor?: number;
  unitLimit?: number;
  supportsAbort?: boolean;
}

export interface DesignDirectionReference {
  schemaVersion: 'design-editor/design-direction-reference/v1';
  id: string;
  conceptSetId: string;
  conceptSetPlanFingerprint: string;
  conceptSetArtifactRevision: number;
  requestId: string;
  directionId: string;
  imageConceptId: string;
  imageContentHash: string;
  imageArtifactRef: string;
  imageOrigin: Extract<DesignImageConcept['origin'], { kind: 'provider' }>;
  status: 'selected';
  executable: false;
  sourceApplyAllowed: false;
  approvalRequired: true;
  createdAt: string;
}

export interface DesignDirectionReferenceData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  directionReferences: {
    revision: number;
    referenceCount: number;
    references: DesignDirectionReference[];
    sourceApplyAllowed: false;
    notes: string[];
  };
  sourceArtifacts?: {
    directionReferences?: string;
  };
  sourceApply?: {
    applied: false;
    allowed: false;
    approvalRequired: true;
  };
}

export interface DesignConceptCommandResult {
  status: 'committed' | 'replayed';
  revision: number;
  conceptSet: DesignConceptSetTransport;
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
  conceptSets?: DesignConceptSetSummary;
  commandResult?: DesignConceptCommandResult;
  sourceArtifacts?: Record<string, string | null>;
  sourceApply?: {
    applied: boolean;
    approvalRequired?: boolean;
  };
}

export interface DesignConceptSetData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  conceptSets: DesignConceptSetSummary;
  aiDesign?: AiDesignVariantData['aiDesign'];
  sourceArtifacts?: {
    conceptSets?: string | null;
  };
  sourceApply?: {
    applied: false;
    approvalRequired?: boolean;
  };
}

export type DesignConversationAssistantState =
  | 'queued'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'unavailable';

export interface DesignConversationTurnTransport {
  schemaVersion: 'design-editor/conversation-turn/v1';
  id: string;
  threadId: string;
  revision: number;
  userMessage: {
    id: string;
    role: 'user';
    content: string;
    createdAt: string;
  };
  assistantMessage: {
    id: string;
    role: 'assistant';
    content: string;
    createdAt: string;
  };
  assistantState: DesignConversationAssistantState;
  targetSnapshot: DesignConceptSetTransport['targetSnapshot'] | null;
  variantSetRefs: Array<{
    conceptSetId: string;
    conceptSetArtifactRevision: number;
    planFingerprint: string;
    requestId: string;
    linkedAt: string;
  }>;
  createdAt: string;
  completedAt?: string;
}

export interface DesignConversationThreadTransport {
  schemaVersion: 'design-editor/conversation-thread/v1';
  id: string;
  turns: DesignConversationTurnTransport[];
  createdAt: string;
  updatedAt: string;
}

export interface DesignConversationData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  conversations: {
    revision: number;
    threadCount: number;
    turnCount: number;
    threads: DesignConversationThreadTransport[];
    sourceApplyAllowed: false;
    notes: string[];
  };
  commandResult?: {
    status: 'committed' | 'replayed';
    revision: number;
    thread: DesignConversationThreadTransport;
    turn: DesignConversationTurnTransport;
    sourceApplyAllowed: false;
  };
  sourceArtifacts?: { conversations?: string };
  sourceApply?: { applied: false; allowed: false };
}

export type ComponentRecipePropValue = string | number | boolean;

export interface ComponentRecipeVariant {
  schemaVersion: 'design-editor/component-recipe-variant/v1';
  kind: 'component-recipe';
  id: string;
  requestId: string;
  directionId: string;
  title: string;
  summary: string;
  targetNodeId: string;
  targetSelector: string;
  recipeRef: {
    registryId: string;
    registryVersion: string;
    manifestHash: `sha256:${string}`;
    recipeId: string;
    recipeRevision: number;
    recipeHash: `sha256:${string}`;
    rendererId: string;
    placementCapability: string;
    dataBinding: {
      id: string;
      schemaVersion: string;
      schemaHash: `sha256:${string}`;
    };
    compiledProps: Readonly<Record<string, ComponentRecipePropValue>>;
    executableLeafIds: readonly string[];
    proposalOnlyLeafIds: readonly string[];
  };
  previewDisposition: 'reversible-preview' | 'proposal-only';
  status: 'generated' | 'previewed' | 'selected' | 'discarded';
  provenance:
    | { kind: 'direct' }
    | {
        kind: 'image-reference-conversion';
        conceptSetId: string;
        conceptSetRevision: number;
        imageConceptId: string;
        imageContentHash: `sha256:${string}`;
      };
  sourceApplyAllowed: false;
  approvalRequired: true;
  preservesRuntimeData: true;
  createdAt: string;
}

export interface ComponentRecipeVariantSummary {
  revision: number;
  variantCount: number;
  variants: ComponentRecipeVariant[];
  sourceApplyAllowed: false;
  registryAvailability: {
    status: 'available' | 'unavailable';
    registryId?: string;
    registryVersion?: string;
    manifestHash?: string;
    reason?: string;
  };
  notes: string[];
}

export interface ComponentRecipeSourceMapping {
  schemaVersion: 'design-editor/component-recipe-source-mapping/v1';
  mapperId: string;
  sourceMappingRevision: string;
  variantId: string;
  registryId: string;
  registryVersion: string;
  manifestHash: `sha256:${string}`;
  recipeId: string;
  recipeRevision: number;
  recipeHash: `sha256:${string}`;
  targetNodeId: string;
  targetSelector: string;
  targetFile: string;
  writeScopes: string[];
  sourceAdapter: string;
  operation: {
    kind: 'set-registered-component-recipe-default';
    adapterId: string;
    targetFile: string;
    recipeId: string;
    compiledProps: Readonly<Record<string, ComponentRecipePropValue>>;
  };
  operationHash: `sha256:${string}`;
  writesSource: false;
  sourceApplyAllowed: false;
}

export interface ComponentRecipeSourceMappingData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  sourceMapping: ComponentRecipeSourceMapping;
  sourceApply: {
    applied: false;
    allowed: false;
    approvalRequired: true;
  };
}

export interface ComponentRecipeVariantData {
  appId: string;
  runId?: string;
  workspaceRoot: string;
  componentRecipes: ComponentRecipeVariantSummary;
  sourceApply?: { applied: false; allowed: false };
  sourceArtifacts?: Record<string, string>;
}

export interface ComponentRecipeRegistryManifest {
  schemaVersion: 'design-editor/component-recipe-registry-manifest/v1';
  registryId: string;
  registryVersion: string;
  manifestHash: `sha256:${string}`;
  recipes: Array<{
    recipeId: string;
    title: string;
    description: string;
    recipeRevision: number;
    recipeHash: `sha256:${string}`;
    rendererId: string;
    targetNodeId: string;
    targetSelector: string;
    placementCapability: string;
    previewDisposition: 'reversible-preview' | 'proposal-only';
    dataBinding: {
      id: string;
      schemaVersion: string;
      schemaHash: `sha256:${string}`;
    };
    props: Array<{
      id: string;
      label: string;
      schema:
        | { kind: 'enum'; values: ComponentRecipePropValue[] }
        | { kind: 'number' | 'integer'; minimum: number; maximum: number }
        | { kind: 'boolean' };
    }>;
    executableLeafIds: string[];
    proposalOnlyLeafIds: string[];
  }>;
}

export interface DesignConceptCommandFields {
  threadId?: string;
  turnId?: string;
  ideationBrief?: DesignIdeationBrief;
  generationPlan?: DesignConceptGenerationPlan;
  expectedRevision?: number;
  idempotencyKey?: string;
  imageOperationId?: string;
  retryImageOperationId?: string;
}

export interface ProviderVariantProposalSet {
  schemaVersion: 'design-editor/variant-control-proposal/v1';
  variants: Array<{
    directionId: string;
    title: string;
    summary: string;
    controlProposals: Array<{
      controlId: string;
      value: string | number;
    }>;
  }>;
}

export interface DesignDirectionPlanningData {
  appId: string;
  runId: string;
  workspaceRoot: string;
  directionPlanning:
    | {
        status: 'completed';
        directions: DesignDirectionPlan[];
        providerId: string;
        modelId: string;
        promptProfileVersion:
          | 'design-editor/direction-planner/v1'
          | 'design-editor/direction-planner/v2';
        promptHash: `sha256:${string}`;
      }
    | {
        status: 'unavailable' | 'failed';
        directions: [];
        reason: string;
        providerId?: string;
        modelId?: string;
        promptProfileVersion:
          | 'design-editor/direction-planner/v1'
          | 'design-editor/direction-planner/v2';
        promptHash: `sha256:${string}`;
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
  componentRecipeApprovalPin?: {
    schemaVersion: 'design-editor/component-recipe-approval-pin/v1';
    candidateId: string;
    candidateIdentityHash: `sha256:${string}`;
    writeScopeHash: `sha256:${string}`;
    recipeHash: `sha256:${string}`;
    manifestHash: `sha256:${string}`;
    sourceMappingRevision: string;
  };
  componentRecipeSourceMapping?: {
    schemaVersion: 'design-editor/component-recipe-source-mapping/v1';
    mapperId: string;
    sourceMappingRevision: string;
    operationHash: `sha256:${string}`;
    sourceAdapter: string;
    targetFile: string;
    writeScopes: string[];
    operation: ComponentRecipeSourceMapping['operation'];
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
  componentRecipeApprovalPin?: SourcePatchCandidate['componentRecipeApprovalPin'];
  componentRecipeSourceMapping?: SourcePatchCandidate['componentRecipeSourceMapping'];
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

export type SourceCandidateWorkOperation =
  | {
      kind?: 'css-variable';
      variable: string;
      value: string;
      targetFile: string;
      tokenPath?: string;
    }
  | {
      kind: 'set-registered-component-recipe-default';
      adapterId: string;
      targetFile: string;
      recipeId: string;
      compiledProps: Readonly<Record<string, string | number | boolean>>;
      operationHash: `sha256:${string}`;
    };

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
  sourceApplyAllowed: false;
  sourceOperations: SourceCandidateWorkOperation[];
  validationGates: string[];
  dynamicDataPolicy: 'preserve-runtime-values';
  integrityHash: `sha256:${string}`;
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
      sourceCandidateWorkPacketIntegrityHash: `sha256:${string}`;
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
  conversations: DesignConversationData | null;
  conceptSets: DesignConceptSetData | null;
  directionReferences: DesignDirectionReferenceData | null;
  componentRecipes: ComponentRecipeVariantData | null;
  preview: PreviewData | null;
  sourcePlan: SourcePlanData | null;
  nextActions: NextActionData | null;
  validation: ValidationData | null;
  loadFailures: Array<{
    capability: string;
    message: string;
  }>;
}
