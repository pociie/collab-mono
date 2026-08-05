import { callDesignEditorBridge } from './mcpBridgeClient';
import type {
  AiDesignVariantData,
  DesignEditorAppSummary,
  DesignConceptCommandFields,
  DesignConceptSetData,
  DesignImageGenerationCancellationData,
  DesignDirectionReferenceData,
  DesignDirectionPlanningData,
  DesignEditorSnapshot,
  BatchPlanData,
  ComponentRecipeRegistryManifest,
  ComponentRecipeSourceMappingData,
  ComponentRecipeVariantData,
  DesignConversationData,
  EditableModelData,
  NextActionData,
  PreviewData,
  ProviderVariantProposalSet,
  QueueData,
  SourceCandidateExportData,
  SourceCandidateMergeApplyReportData,
  SourceCandidateMergeProposalData,
  SourceCandidatePlanExportData,
  SourceCandidateWorkPacketExportData,
  SourcePatchCandidate,
  SourcePlanData,
  ValidationData,
} from './toolTypes';
import type { DesignIdeationBrief } from '../ideation/designIdeationModel';
import { planDesignDirectionsWithLocalCodex } from '../prompt-engineering/designPromptClient';
import { designEditorToolSessionHeaders } from './toolSessionBinding';

interface SnapshotInput {
  appId: string;
  runId?: string;
  workspaceRoot?: string;
}

export async function endDesignEditorToolSession(): Promise<void> {
  const response = await fetch('/api/tool-session/logout', {
    method: 'POST',
    credentials: 'include',
    headers: designEditorToolSessionHeaders(),
    cache: 'no-store',
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => undefined)) as
      | { summary?: unknown }
      | undefined;
    throw new Error(
      typeof payload?.summary === 'string'
        ? payload.summary
        : 'Design Editor tool session을 종료하지 못했습니다.',
    );
  }
}

function cleanCommonInput(input: SnapshotInput) {
  return {
    appId: input.appId,
    ...(input.runId ? { runId: input.runId } : {}),
    ...(input.workspaceRoot ? { workspaceRoot: input.workspaceRoot } : {}),
  };
}

export async function discoverDesignEditorApps(workspaceRoot?: string) {
  const result = await callDesignEditorBridge<{ apps: DesignEditorAppSummary[] }>(
    'designEditor.discoverApps',
    workspaceRoot ? { workspaceRoot } : {},
  );
  return result.payload.data?.apps ?? [];
}

async function settleSnapshotCapability<T>(
  capability: string,
  request: Promise<{ payload: { data?: T } }>,
): Promise<{
  capability: string;
  data: T | null;
  failure?: { capability: string; message: string };
}> {
  try {
    const result = await request;
    return {
      capability,
      data: result.payload.data ?? null,
    };
  } catch (error) {
    return {
      capability,
      data: null,
      failure: {
        capability,
        message: error instanceof Error ? error.message : String(error),
      },
    };
  }
}

export async function loadDesignConversations(
  input: SnapshotInput,
): Promise<DesignConversationData | null> {
  const result = await callDesignEditorBridge<DesignConversationData>(
    'designEditor.getDesignConversations',
    cleanCommonInput(input),
  );
  return result.payload.data ?? null;
}

export async function loadDesignEditorSnapshot(
  input: SnapshotInput,
): Promise<DesignEditorSnapshot> {
  const common = cleanCommonInput(input);
  const [
    appsResult,
    modelResult,
    queueResult,
    conversationsResult,
    conceptSetsResult,
    directionReferencesResult,
    componentRecipesResult,
    previewResult,
    sourcePlanResult,
    nextActionsResult,
    validationResult,
  ] = await Promise.all([
    settleSnapshotCapability(
      'apps',
      callDesignEditorBridge<{ apps: DesignEditorAppSummary[] }>('designEditor.discoverApps', {
        ...(input.workspaceRoot ? { workspaceRoot: input.workspaceRoot } : {}),
      }),
    ),
    settleSnapshotCapability(
      'model',
      callDesignEditorBridge<EditableModelData>('designEditor.getEditableModel', common),
    ),
    settleSnapshotCapability(
      'queue',
      callDesignEditorBridge<QueueData>('designEditor.getQueue', common),
    ),
    settleSnapshotCapability(
      'conversations',
      callDesignEditorBridge<DesignConversationData>('designEditor.getDesignConversations', common),
    ),
    settleSnapshotCapability(
      'conceptSets',
      callDesignEditorBridge<DesignConceptSetData>('designEditor.getDesignConceptSets', common),
    ),
    settleSnapshotCapability(
      'directionReferences',
      callDesignEditorBridge<DesignDirectionReferenceData>(
        'designEditor.getDesignDirectionReferences',
        common,
      ),
    ),
    settleSnapshotCapability(
      'componentRecipes',
      callDesignEditorBridge<ComponentRecipeVariantData>(
        'designEditor.getComponentRecipeVariants',
        common,
      ),
    ),
    settleSnapshotCapability(
      'preview',
      callDesignEditorBridge<PreviewData>('designEditor.getPreview', common),
    ),
    settleSnapshotCapability(
      'sourcePlan',
      callDesignEditorBridge<SourcePlanData>('designEditor.exportSourcePlan', {
        ...common,
        includeOperations: true,
      }),
    ),
    settleSnapshotCapability(
      'nextActions',
      callDesignEditorBridge<NextActionData>('designEditor.getNextActions', common),
    ),
    settleSnapshotCapability(
      'validation',
      callDesignEditorBridge<ValidationData>('designEditor.validateRun', common),
    ),
  ]);
  const loadFailures = [
    appsResult.failure,
    modelResult.failure,
    queueResult.failure,
    conversationsResult.failure,
    conceptSetsResult.failure,
    directionReferencesResult.failure,
    componentRecipesResult.failure,
    previewResult.failure,
    sourcePlanResult.failure,
    nextActionsResult.failure,
    validationResult.failure,
  ].filter((failure): failure is { capability: string; message: string } => failure !== undefined);

  return {
    apps: appsResult.data?.apps ?? [],
    model: modelResult.data,
    queue: queueResult.data,
    conversations: conversationsResult.data,
    conceptSets: conceptSetsResult.data,
    directionReferences: directionReferencesResult.data,
    componentRecipes: componentRecipesResult.data,
    preview: previewResult.data,
    sourcePlan: sourcePlanResult.data,
    nextActions: nextActionsResult.data,
    validation: validationResult.data,
    loadFailures,
  };
}

export async function linkDesignConversationVariantSet(
  input: SnapshotInput & {
    expectedRevision?: number;
    idempotencyKey: string;
    threadId: string;
    turnId: string;
    conceptSetId: string;
    conceptSetArtifactRevision: number;
    planFingerprint: string;
    requestId: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<DesignConversationData>(
    'designEditor.linkDesignConversationVariantSet',
    {
      ...cleanCommonInput(input),
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      threadId: input.threadId,
      turnId: input.turnId,
      conceptSetId: input.conceptSetId,
      conceptSetArtifactRevision: input.conceptSetArtifactRevision,
      planFingerprint: input.planFingerprint,
      requestId: input.requestId,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function recoverDesignConversationTurn(
  input: SnapshotInput & {
    expectedRevision?: number;
    expectedTurnRevision: number;
    idempotencyKey: string;
    threadId: string;
    turnId: string;
    recovery: 'cancel' | 'retry';
    recoveredAt: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<DesignConversationData>(
    'designEditor.recoverDesignConversationTurn',
    {
      ...cleanCommonInput(input),
      expectedRevision: input.expectedRevision,
      expectedTurnRevision: input.expectedTurnRevision,
      idempotencyKey: input.idempotencyKey,
      threadId: input.threadId,
      turnId: input.turnId,
      recovery: input.recovery,
      recoveredAt: input.recoveredAt,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function selectDesignDirectionReference(
  input: SnapshotInput & {
    conceptSetId: string;
    conceptSetArtifactRevision: number;
    imageConceptId: string;
    imageContentHash: string;
    expectedRevision?: number;
    idempotencyKey: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<DesignDirectionReferenceData>(
    'designEditor.selectDesignDirectionReference',
    {
      ...cleanCommonInput(input),
      conceptSetId: input.conceptSetId,
      conceptSetArtifactRevision: input.conceptSetArtifactRevision,
      imageConceptId: input.imageConceptId,
      imageContentHash: input.imageContentHash,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function enqueueDesignRequest(
  input: SnapshotInput & {
    requestText: string;
    targetNodeIds: string[];
    targetPropertyIds?: string[];
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<QueueData>('designEditor.enqueueRequest', {
    ...cleanCommonInput(input),
    requestText: input.requestText,
    targetNodeIds: input.targetNodeIds,
    targetPropertyIds: input.targetPropertyIds,
    notes: input.notes,
  });
  return result.payload.data ?? null;
}

export async function enqueueAiDesignRequest(
  input: SnapshotInput & {
    requestText: string;
    targetNodeIds: string[];
    targetPropertyIds?: string[];
    targetOverlayIds?: string[];
    targetOverlaySelectors?: string[];
    selectedTargetLabel?: string;
    notes?: string;
  } & DesignConceptCommandFields,
) {
  const result = await callDesignEditorBridge<AiDesignVariantData>(
    'designEditor.enqueueAiDesignRequest',
    {
      ...cleanCommonInput(input),
      requestText: input.requestText,
      targetNodeIds: input.targetNodeIds,
      targetPropertyIds: input.targetPropertyIds,
      targetOverlayIds: input.targetOverlayIds,
      targetOverlaySelectors: input.targetOverlaySelectors,
      selectedTargetLabel: input.selectedTargetLabel,
      threadId: input.threadId,
      turnId: input.turnId,
      ideationBrief: input.ideationBrief,
      generationPlan: input.generationPlan,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function generateDesignVariants(
  input: SnapshotInput & {
    requestId: string;
    variantId?: string;
    providerProposal?: ProviderVariantProposalSet;
    notes?: string;
  } & DesignConceptCommandFields,
) {
  const result = await callDesignEditorBridge<AiDesignVariantData>(
    'designEditor.generateDesignVariants',
    {
      ...cleanCommonInput(input),
      requestId: input.requestId,
      variantId: input.variantId,
      threadId: input.threadId,
      turnId: input.turnId,
      ideationBrief: input.ideationBrief,
      generationPlan: input.generationPlan,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      imageOperationId: input.imageOperationId,
      retryImageOperationId: input.retryImageOperationId,
      providerProposal: input.providerProposal,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function requestStructuredDesignDirectionPlan(
  input: SnapshotInput & {
    brief: DesignIdeationBrief;
    targetCount: number;
  },
) {
  return (await planDesignDirectionsWithLocalCodex({
    brief: input.brief,
    targetCount: input.targetCount,
  })) satisfies DesignDirectionPlanningData['directionPlanning'];
}

export async function cancelDesignImageGeneration(
  input: SnapshotInput & {
    operationId: string;
    reason?: string;
  },
) {
  const result = await callDesignEditorBridge<DesignImageGenerationCancellationData>(
    'designEditor.cancelDesignImageGeneration',
    {
      ...cleanCommonInput(input),
      operationId: input.operationId,
      reason: input.reason,
    },
  );
  return result.payload.data?.cancellation ?? null;
}

export async function loadDesignConceptSets(input: SnapshotInput) {
  const result = await callDesignEditorBridge<DesignConceptSetData>(
    'designEditor.getDesignConceptSets',
    cleanCommonInput(input),
  );
  return result.payload.data ?? null;
}

export async function loadComponentRecipeVariants(input: SnapshotInput) {
  const result = await callDesignEditorBridge<ComponentRecipeVariantData>(
    'designEditor.getComponentRecipeVariants',
    cleanCommonInput(input),
  );
  return result.payload.data ?? null;
}

export async function publishComponentRecipeRegistryManifest(
  input: SnapshotInput & {
    manifest: ComponentRecipeRegistryManifest;
    expectedRevision?: number;
    idempotencyKey: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<{
    publicationResult: {
      status: 'committed' | 'replayed';
      revision: number;
      manifest: ComponentRecipeRegistryManifest;
    };
  }>('designEditor.publishComponentRecipeRegistryManifest', {
    ...cleanCommonInput(input),
    manifest: input.manifest,
    expectedRevision: input.expectedRevision,
    idempotencyKey: input.idempotencyKey,
    notes: input.notes,
  });
  return result.payload.data ?? null;
}

export async function generateComponentRecipeVariants(
  input: SnapshotInput & {
    requestId: string;
    allowedRecipeIds?: string[];
    expectedRevision?: number;
    idempotencyKey: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<ComponentRecipeVariantData>(
    'designEditor.generateComponentRecipeVariants',
    {
      ...cleanCommonInput(input),
      requestId: input.requestId,
      allowedRecipeIds: input.allowedRecipeIds,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function convertImageReferenceToRecipe(
  input: SnapshotInput & {
    conceptSetId: string;
    conceptSetRevision: number;
    imageConceptId: string;
    imageContentHash: string;
    allowedRecipeIds?: string[];
    expectedRevision?: number;
    idempotencyKey: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<ComponentRecipeVariantData>(
    'designEditor.convertImageReferenceToRecipe',
    {
      ...cleanCommonInput(input),
      conceptSetId: input.conceptSetId,
      conceptSetRevision: input.conceptSetRevision,
      imageConceptId: input.imageConceptId,
      imageContentHash: input.imageContentHash,
      allowedRecipeIds: input.allowedRecipeIds,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function discardComponentRecipeVariant(
  input: SnapshotInput & {
    variantId: string;
    expectedRevision?: number;
    idempotencyKey: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<ComponentRecipeVariantData>(
    'designEditor.discardComponentRecipeVariant',
    {
      ...cleanCommonInput(input),
      variantId: input.variantId,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function selectComponentRecipeVariant(
  input: SnapshotInput & {
    variantId: string;
    expectedRevision?: number;
    idempotencyKey: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<ComponentRecipeVariantData>(
    'designEditor.selectComponentRecipeVariant',
    {
      ...cleanCommonInput(input),
      variantId: input.variantId,
      expectedRevision: input.expectedRevision,
      idempotencyKey: input.idempotencyKey,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function mapComponentRecipeSource(
  input: SnapshotInput & {
    variantId: string;
  },
) {
  const result = await callDesignEditorBridge<ComponentRecipeSourceMappingData>(
    'designEditor.mapComponentRecipeSource',
    {
      ...cleanCommonInput(input),
      variantId: input.variantId,
    },
  );
  return result.payload.data ?? null;
}

export async function previewDesignVariant(
  input: SnapshotInput & {
    requestId: string;
    variantId?: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<AiDesignVariantData>(
    'designEditor.previewDesignVariant',
    {
      ...cleanCommonInput(input),
      requestId: input.requestId,
      variantId: input.variantId,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function discardDesignVariant(
  input: SnapshotInput & {
    requestId: string;
    variantId?: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<AiDesignVariantData>(
    'designEditor.discardDesignVariant',
    {
      ...cleanCommonInput(input),
      requestId: input.requestId,
      variantId: input.variantId,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function planDesignBatch(input: SnapshotInput & { requestIds?: string[] }) {
  const result = await callDesignEditorBridge<BatchPlanData>('designEditor.planBatch', {
    ...cleanCommonInput(input),
    requestIds: input.requestIds,
  });
  return result.payload.data ?? null;
}

export async function createPreviewPatch(
  input: SnapshotInput & {
    taskId: string;
    targetSelector: string;
    operations: Array<{
      kind: 'css-variable' | 'class-toggle' | 'inline-style' | 'attribute' | 'text-content';
      name: string;
      value: string;
    }>;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<PreviewData>('designEditor.createPreviewPatch', {
    ...cleanCommonInput(input),
    taskId: input.taskId,
    targetSelector: input.targetSelector,
    operations: input.operations,
    notes: input.notes,
  });
  return result.payload.data ?? null;
}

export async function reviewPreviewPatch(
  input: SnapshotInput & {
    previewPatchId: string;
    reviewStatus: 'accepted' | 'pending-review' | 'rejected';
    sourcePatchPlanIncluded?: boolean;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<PreviewData>('designEditor.reviewPreview', {
    ...cleanCommonInput(input),
    previewPatchId: input.previewPatchId,
    reviewStatus: input.reviewStatus,
    sourcePatchPlanIncluded: input.sourcePatchPlanIncluded,
    notes: input.notes,
  });
  return result.payload.data ?? null;
}

export async function exportSourceCandidates(
  input: SnapshotInput & {
    candidates: SourcePatchCandidate[];
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<SourceCandidateExportData>(
    'designEditor.exportSourceCandidates',
    {
      ...cleanCommonInput(input),
      candidates: input.candidates,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function exportSourceCandidatePlan(
  input: SnapshotInput & {
    candidates: SourcePatchCandidate[];
    acceptedPreviewPatchIds?: string[];
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<SourceCandidatePlanExportData>(
    'designEditor.exportSourceCandidatePlan',
    {
      ...cleanCommonInput(input),
      candidates: input.candidates,
      acceptedPreviewPatchIds: input.acceptedPreviewPatchIds,
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function exportSourceCandidateWorkPackets(
  input: SnapshotInput & {
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<SourceCandidateWorkPacketExportData>(
    'designEditor.exportSourceCandidateWorkPackets',
    {
      ...cleanCommonInput(input),
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function exportSourceCandidateMergeProposal(
  input: SnapshotInput & {
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<SourceCandidateMergeProposalData>(
    'designEditor.exportSourceCandidateMergeProposal',
    {
      ...cleanCommonInput(input),
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function exportSourceCandidateMergeApplyReport(
  input: SnapshotInput & {
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<SourceCandidateMergeApplyReportData>(
    'designEditor.exportSourceCandidateMergeApplyReport',
    {
      ...cleanCommonInput(input),
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}
