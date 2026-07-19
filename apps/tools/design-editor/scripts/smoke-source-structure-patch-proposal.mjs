import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const workPacketsPath = path.join(evidenceRunDir, 'source-structure-work-packets.json');
const reportPath = path.join(evidenceRunDir, 'source-structure-patch-proposal.json');
const selectedDetailFile =
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx';
const selectedDetailPath = path.join(repoRoot, selectedDetailFile);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function countRuntimeExpressions(sourceSnippet) {
  return (sourceSnippet.match(/\bprops\.|module\?\.|viewModel\.|sourceMode|sourceLabel/g) ?? [])
    .length;
}

function locateSingleLineAnchor(sourceText, packet) {
  const lines = sourceText.split(/(?<=\n)/);
  const foundAnchors = packet.sourceAnchors.filter(anchor => anchor.foundInSource);
  const anchors = [
    ...foundAnchors.filter(anchor => anchor.attribute !== 'data-component'),
    ...foundAnchors.filter(anchor => anchor.attribute === 'data-component'),
  ];
  const lineIndex = anchors.reduce((foundIndex, anchor) => {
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

function patchProposalFromPacket(workPackets, packet, sourceText) {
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

await mkdir(evidenceRunDir, { recursive: true });

const [workPackets, sourceBefore] = await Promise.all([
  readFile(workPacketsPath, 'utf8').then(JSON.parse),
  readFile(selectedDetailPath, 'utf8'),
]);

assert(
  workPackets.schemaVersion === 'design-editor/source-structure-work-packets/v1',
  'Work packets must use design-editor/source-structure-work-packets/v1.',
);
assert(workPackets.runId === evidenceRunId, 'Work packets must belong to the evidence run.');
assert(workPackets.sourceApplyAllowed === false, 'Work packets must not allow source apply.');
assert(workPackets.writesSource === false, 'Work packets must not write source.');
assert(
  workPackets.mutatesSourceApplyWork === false,
  'Work packets must not mutate source apply work.',
);
assert(
  workPackets.assertions.operationPlanReadyForReview === true,
  'Work packets must come from a reviewed operation plan.',
);
assert(
  workPackets.assertions.allPacketsRequirePatchAuthoring === true,
  'Work packets must require exact patch authoring.',
);

const proposals = workPackets.packets.map(packet =>
  patchProposalFromPacket(workPackets, packet, sourceBefore),
);

const report = {
  schemaVersion: 'design-editor/source-structure-patch-proposal/v1',
  id: `source-structure-patch-proposal-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt: new Date().toISOString(),
  sourceStructureWorkPacketsId: workPackets.id,
  status: 'ready-for-coordinator-review',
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
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke captures exact source patch proposal text for coordinator review only.',
    'The selected target contains a runtime expression, so coordinator review must acknowledge that the selected target display would be removed while surrounding runtime data remains preserved.',
    'No source file is modified and no source-apply work packet is mutated.',
  ],
};

assert(
  report.proposals.length === 1,
  'Expected one source-structure patch proposal for the evidence run.',
);
assert(
  report.proposals[0].beforeSnippet.includes('data-slot="proposed-action"'),
  'Patch proposal must capture the proposed-action line.',
);
assert(
  report.proposals[0].beforeSnippet.includes('props.module.recommendedAction'),
  'Patch proposal must record selected target runtime expression impact.',
);
assert(
  report.proposals[0].afterSnippet === '',
  'Remove-line proposal should use an empty afterSnippet.',
);
assert(
  report.proposals[0].revertSnippet === report.proposals[0].beforeSnippet,
  'Revert snippet must restore the captured source line.',
);
assert(
  report.proposals[0].requiresDynamicDataAcknowledgement === true,
  'Runtime expression removal must require coordinator acknowledgement.',
);
assert(
  report.proposals.every(proposal => proposal.sourceApplyAllowed === false),
  'Patch proposals must not allow source apply.',
);
assert(
  report.proposals.every(proposal => proposal.writesSource === false),
  'Patch proposals must not write source.',
);
assert(
  report.proposals.every(proposal => proposal.mutatesSourceApplyWork === false),
  'Patch proposals must not mutate source apply work.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure patch proposal smoke.',
);

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`source structure patch proposal exported: ${path.relative(repoRoot, reportPath)}`);
