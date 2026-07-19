export const SAFE_DESIGN_EDITOR_TOOLS = [
  'designEditor.discoverApps',
  'designEditor.getEditableModel',
  'designEditor.getQueue',
  'designEditor.planBatch',
  'designEditor.getPreview',
  'designEditor.enqueueRequest',
  'designEditor.enqueueAiDesignRequest',
  'designEditor.generateDesignVariants',
  'designEditor.previewDesignVariant',
  'designEditor.acceptDesignVariant',
  'designEditor.discardDesignVariant',
  'designEditor.createPreviewPatch',
  'designEditor.reviewPreview',
  'designEditor.exportSourceCandidates',
  'designEditor.exportSourceCandidatePlan',
  'designEditor.exportSourceCandidateWorkPackets',
  'designEditor.exportSourceCandidateMergeProposal',
  'designEditor.exportSourceCandidateMergeApplyReport',
  'designEditor.exportSourcePlan',
  'designEditor.validateRun',
  'designEditor.getNextActions',
] as const;

export type SafeDesignEditorTool = (typeof SAFE_DESIGN_EDITOR_TOOLS)[number];

export function isSafeDesignEditorTool(value: string): value is SafeDesignEditorTool {
  return SAFE_DESIGN_EDITOR_TOOLS.some(tool => tool === value);
}
