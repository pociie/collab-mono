import type {
  SourceStructureWorkPackets,
  SourceStructureWorkPacket,
} from './sourceStructureWorkPacketModel';

export type SourceStructurePatchProposal = {
  schemaVersion: 'design-editor/source-structure-patch-proposal/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceStructureWorkPacketsId: string;
  status: 'ready-for-coordinator-review' | 'blocked-by-work-packet';
  sourceApplyAllowed: false;
  writesSource: false;
  mutatesSourceApplyWork: false;
  proposals: Array<{
    id: string;
    workPacketId: string;
    operationId: string;
    candidateId: string;
    targetFile: string;
    targetSelector: string;
    patchKind: 'remove-jsx-line-by-anchor' | 'manual-structure-patch-required';
    status: 'draft';
    lineStart: number | null;
    lineEnd: number | null;
    beforeSnippet: string;
    afterSnippet: string;
    revertSnippet: string;
    sourceContainsBeforeSnippet: boolean;
    selectedTargetRuntimeExpressionCount: number;
    requiresDynamicDataAcknowledgement: boolean;
    dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target';
    sourceApplyAllowed: false;
    writesSource: false;
    mutatesSourceApplyWork: false;
    reason: string;
  }>;
  summary: {
    proposalCount: number;
    exactPatchProposalCount: number;
    manualPatchRequiredCount: number;
    sourceWriteCount: 0;
  };
  assertions: {
    referencesWorkPackets: boolean;
    allProposalsHaveBeforeSnippet: boolean;
    allProposalsHaveRevertSnippet: boolean;
    allSourceSnippetsFound: boolean;
    noSourceWrites: boolean;
    noSourceApplyWorkMutation: boolean;
    sourceApplyBlocked: boolean;
  };
  notes: string[];
};

export function sourceStructurePatchProposalFromWorkPackets(
  workPackets: SourceStructureWorkPackets,
  sourceFiles: Record<string, string>,
  options: { generatedAt: string; id?: string },
): SourceStructurePatchProposal {
  const canAuthorPatch =
    workPackets.assertions.operationPlanReadyForReview &&
    workPackets.assertions.allPacketsRequirePatchAuthoring &&
    workPackets.assertions.allPacketsHaveRevertRequirement;
  const proposals = canAuthorPatch
    ? workPackets.packets.map(packet =>
        patchProposalFromWorkPacket(workPackets, packet, sourceFiles[packet.targetFile] ?? ''),
      )
    : [];

  return {
    schemaVersion: 'design-editor/source-structure-patch-proposal/v1',
    id: options.id ?? `source-structure-patch-proposal-${workPackets.runId}`,
    runId: workPackets.runId,
    generatedAt: options.generatedAt,
    sourceStructureWorkPacketsId: workPackets.id,
    status: canAuthorPatch ? 'ready-for-coordinator-review' : 'blocked-by-work-packet',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    proposals,
    summary: {
      proposalCount: proposals.length,
      exactPatchProposalCount: proposals.filter(
        proposal => proposal.patchKind === 'remove-jsx-line-by-anchor',
      ).length,
      manualPatchRequiredCount: proposals.filter(
        proposal => proposal.patchKind === 'manual-structure-patch-required',
      ).length,
      sourceWriteCount: 0,
    },
    assertions: {
      referencesWorkPackets:
        workPackets.schemaVersion === 'design-editor/source-structure-work-packets/v1',
      allProposalsHaveBeforeSnippet: proposals.every(proposal => proposal.beforeSnippet.length > 0),
      allProposalsHaveRevertSnippet: proposals.every(proposal => proposal.revertSnippet.length > 0),
      allSourceSnippetsFound: proposals.every(proposal => proposal.sourceContainsBeforeSnippet),
      noSourceWrites: proposals.every(proposal => proposal.writesSource === false),
      noSourceApplyWorkMutation: proposals.every(
        proposal => proposal.mutatesSourceApplyWork === false,
      ),
      sourceApplyBlocked: proposals.every(proposal => proposal.sourceApplyAllowed === false),
    },
    notes: [
      'Patch proposals capture exact before/after/revert text for coordinator review only.',
      'This artifact does not mutate source and is not consumable by source apply until a later approval packet accepts exact patch text.',
      'If a selected target contains runtime expressions, coordinator review must acknowledge that the selected target display may be removed while runtime data outside the target remains preserved.',
    ],
  };
}

function patchProposalFromWorkPacket(
  workPackets: SourceStructureWorkPackets,
  packet: SourceStructureWorkPacket,
  sourceText: string,
): SourceStructurePatchProposal['proposals'][number] {
  const located = locateSingleLineAnchor(sourceText, packet);
  const runtimeExpressionCount = countRuntimeExpressions(located.beforeSnippet);
  const patchKind =
    located.beforeSnippet.length > 0
      ? 'remove-jsx-line-by-anchor'
      : 'manual-structure-patch-required';

  return {
    id: `source-structure-patch-${packet.operationId}`,
    workPacketId: packet.id,
    operationId: packet.operationId,
    candidateId: packet.candidateId,
    targetFile: packet.targetFile,
    targetSelector: packet.targetSelector,
    patchKind,
    status: 'draft',
    lineStart: located.lineNumber,
    lineEnd: located.lineNumber,
    beforeSnippet: located.beforeSnippet,
    afterSnippet: patchKind === 'remove-jsx-line-by-anchor' ? '' : located.beforeSnippet,
    revertSnippet: located.beforeSnippet,
    sourceContainsBeforeSnippet:
      located.beforeSnippet.length > 0 && sourceText.includes(located.beforeSnippet),
    selectedTargetRuntimeExpressionCount: runtimeExpressionCount,
    requiresDynamicDataAcknowledgement: runtimeExpressionCount > 0,
    dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    reason: `${packet.reason} Exact patch text is captured from ${workPackets.id} for coordinator review only.`,
  };
}

function locateSingleLineAnchor(sourceText: string, packet: SourceStructureWorkPacket) {
  const lines = sourceText.split(/(?<=\n)/);
  const foundAnchors = packet.sourceAnchors.filter(anchor => anchor.foundInSource);
  const anchors = [
    ...foundAnchors.filter(anchor => anchor.attribute !== 'data-component'),
    ...foundAnchors.filter(anchor => anchor.attribute === 'data-component'),
  ];
  const lineIndex = anchors.reduce<number>((foundIndex, anchor) => {
    if (foundIndex >= 0) return foundIndex;
    return lines.findIndex(
      line =>
        line.includes(`${anchor.attribute}="${anchor.value}"`) ||
        line.includes(`${anchor.attribute}='${anchor.value}'`),
    );
  }, -1);

  if (lineIndex < 0) {
    return { lineNumber: null, beforeSnippet: '' };
  }

  return {
    lineNumber: lineIndex + 1,
    beforeSnippet: lines[lineIndex],
  };
}

function countRuntimeExpressions(sourceSnippet: string) {
  return (sourceSnippet.match(/\bprops\.|module\?\.|viewModel\.|sourceMode|sourceLabel/g) ?? [])
    .length;
}
