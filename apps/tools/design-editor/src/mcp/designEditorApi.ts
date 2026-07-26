import { callDesignEditorBridge } from './mcpBridgeClient';
import type {
  AiDesignVariantData,
  DesignEditorAppSummary,
  DesignEditorSnapshot,
  BatchPlanData,
  EditableModelData,
  NextActionData,
  PreviewData,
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

interface SnapshotInput {
  appId: string;
  runId?: string;
  workspaceRoot?: string;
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

export async function loadDesignEditorSnapshot(
  input: SnapshotInput,
): Promise<DesignEditorSnapshot> {
  const common = cleanCommonInput(input);
  const [
    appsResult,
    modelResult,
    queueResult,
    previewResult,
    sourcePlanResult,
    nextActionsResult,
    validationResult,
  ] = await Promise.all([
    callDesignEditorBridge<{ apps: DesignEditorAppSummary[] }>('designEditor.discoverApps', {
      ...(input.workspaceRoot ? { workspaceRoot: input.workspaceRoot } : {}),
    }),
    callDesignEditorBridge<EditableModelData>('designEditor.getEditableModel', common),
    callDesignEditorBridge<QueueData>('designEditor.getQueue', common),
    callDesignEditorBridge<PreviewData>('designEditor.getPreview', common),
    callDesignEditorBridge<SourcePlanData>('designEditor.exportSourcePlan', {
      ...common,
      includeOperations: true,
    }),
    callDesignEditorBridge<NextActionData>('designEditor.getNextActions', common),
    callDesignEditorBridge<ValidationData>('designEditor.validateRun', common),
  ]);

  return {
    apps: appsResult.payload.data?.apps ?? [],
    model: modelResult.payload.data ?? null,
    queue: queueResult.payload.data ?? null,
    preview: previewResult.payload.data ?? null,
    sourcePlan: sourcePlanResult.payload.data ?? null,
    nextActions: nextActionsResult.payload.data ?? null,
    validation: validationResult.payload.data ?? null,
  };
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
  },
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
      notes: input.notes,
    },
  );
  return result.payload.data ?? null;
}

export async function generateDesignVariants(
  input: SnapshotInput & {
    requestId: string;
    variantId?: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<AiDesignVariantData>(
    'designEditor.generateDesignVariants',
    {
      ...cleanCommonInput(input),
      requestId: input.requestId,
      variantId: input.variantId,
      notes: input.notes,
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

export async function acceptDesignVariant(
  input: SnapshotInput & {
    requestId: string;
    variantId?: string;
    notes?: string;
  },
) {
  const result = await callDesignEditorBridge<AiDesignVariantData>(
    'designEditor.acceptDesignVariant',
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
