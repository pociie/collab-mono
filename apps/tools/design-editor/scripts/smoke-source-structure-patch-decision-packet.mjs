import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const patchProposalPath = path.join(evidenceRunDir, 'source-structure-patch-proposal.json');
const reportPath = path.join(evidenceRunDir, 'source-structure-patch-decision-packet.json');
const selectedDetailFile =
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx';
const selectedDetailPath = path.join(repoRoot, selectedDetailFile);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function decision(
  id,
  label,
  allowed,
  resultingStatus,
  resultingNextPacket,
  acknowledgesRuntimeExpressionImpact,
  reason,
  reviewArtifacts,
) {
  return {
    id,
    label,
    allowed,
    resultingStatus,
    resultingNextPacket,
    requiresManualCoordinatorAction: true,
    acknowledgesRuntimeExpressionImpact,
    writesSource: false,
    mutatesSourceApplyWork: false,
    createsSourceApplyPacket: false,
    reason,
    reviewArtifacts,
  };
}

await mkdir(evidenceRunDir, { recursive: true });

const [patchProposal, sourceBefore] = await Promise.all([
  readFile(patchProposalPath, 'utf8').then(JSON.parse),
  readFile(selectedDetailPath, 'utf8'),
]);

assert(
  patchProposal.schemaVersion === 'design-editor/source-structure-patch-proposal/v1',
  'Patch proposal must use design-editor/source-structure-patch-proposal/v1.',
);
assert(patchProposal.runId === evidenceRunId, 'Patch proposal must belong to the evidence run.');
assert(patchProposal.sourceApplyAllowed === false, 'Patch proposal must not allow source apply.');
assert(patchProposal.writesSource === false, 'Patch proposal must not write source.');
assert(
  patchProposal.mutatesSourceApplyWork === false,
  'Patch proposal must not mutate source apply work.',
);

const exactPatchEvidencePassed =
  patchProposal.status === 'ready-for-coordinator-review' &&
  patchProposal.assertions.allProposalsHaveBeforeSnippet &&
  patchProposal.assertions.allProposalsHaveRevertSnippet &&
  patchProposal.assertions.allSourceSnippetsFound &&
  patchProposal.assertions.sourceApplyBlocked;
const runtimeExpressionImpactRequiresAcknowledgement = patchProposal.proposals.some(
  proposal => proposal.requiresDynamicDataAcknowledgement,
);
const reviewArtifacts = [
  `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-patch-proposal.json`,
  `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-work-packets.json`,
  `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-operation-plan.json`,
];

const availableDecisions = [
  decision(
    'approve-source-structure-patch-text',
    'Approve exact patch text for apply planning',
    exactPatchEvidencePassed,
    'approved-for-apply-planning',
    'source-structure-apply-plan',
    runtimeExpressionImpactRequiresAcknowledgement,
    exactPatchEvidencePassed
      ? 'Coordinator may approve exact patch text so a later packet can plan apply/revert commands with explicit approval gates.'
      : 'Exact patch and revert snippet evidence is not strong enough to open apply planning.',
    reviewArtifacts,
  ),
  decision(
    'defer-source-structure-patch-text',
    'Defer for patch revision',
    true,
    'deferred',
    'source-structure-patch-revision-task',
    false,
    'Keeps the structural patch proposal open while exact patch text, runtime-expression impact, or revert evidence is revised.',
    reviewArtifacts,
  ),
  decision(
    'reject-source-structure-patch-text',
    'Reject exact patch text',
    true,
    'rejected',
    'none',
    false,
    'Closes this structural patch proposal without writing source or creating source apply packets.',
    reviewArtifacts,
  ),
];

const report = {
  schemaVersion: 'design-editor/source-structure-patch-decision-packet/v1',
  id: `source-structure-patch-decision-packet-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt: new Date().toISOString(),
  sourceStructurePatchProposalId: patchProposal.id,
  packetStatus: exactPatchEvidencePassed
    ? 'ready-for-manual-decision'
    : 'blocked-missing-exact-patch',
  recommendedDecision: exactPatchEvidencePassed
    ? 'manual-review-required'
    : 'defer-until-exact-patch-evidence-passes',
  availableDecisions,
  assertions: {
    referencesPatchProposal:
      patchProposal.schemaVersion === 'design-editor/source-structure-patch-proposal/v1',
    exactPatchEvidencePassed,
    runtimeExpressionImpactRequiresAcknowledgement,
    decisionPacketDoesNotWriteSource: availableDecisions.every(item => item.writesSource === false),
    decisionPacketDoesNotMutateSourceApplyWork: availableDecisions.every(
      item => item.mutatesSourceApplyWork === false,
    ),
    approvedDecisionDoesNotCreateSourceApplyPacket: availableDecisions
      .filter(item => item.resultingStatus === 'approved-for-apply-planning')
      .every(item => item.createsSourceApplyPacket === false),
    approvedDecisionRequiresManualCoordinatorAction: availableDecisions
      .filter(item => item.resultingStatus === 'approved-for-apply-planning')
      .every(item => item.requiresManualCoordinatorAction),
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports coordinator decisions for exact source-structure patch text only.',
    'Approve opens a later apply-plan packet; it does not create source apply packets or modify source.',
    'Runtime expression impact is explicit because the selected target contains props.module.recommendedAction.',
  ],
};

assert(
  report.packetStatus === 'ready-for-manual-decision',
  'Patch decision packet should be ready for manual decision.',
);
assert(
  report.availableDecisions.length === 3,
  'Patch decision packet should expose approve, defer, and reject decisions.',
);
assert(
  report.availableDecisions.find(item => item.id === 'approve-source-structure-patch-text')
    ?.allowed === true,
  'Approve patch text should be allowed for this evidence run.',
);
assert(
  report.availableDecisions.find(item => item.id === 'approve-source-structure-patch-text')
    ?.acknowledgesRuntimeExpressionImpact === true,
  'Approve decision must acknowledge runtime expression impact.',
);
assert(
  report.availableDecisions.every(item => item.writesSource === false),
  'Decisions must not write source.',
);
assert(
  report.availableDecisions.every(item => item.mutatesSourceApplyWork === false),
  'Decisions must not mutate source apply work.',
);
assert(
  report.availableDecisions.every(item => item.createsSourceApplyPacket === false),
  'Decisions must not create source apply packets.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure patch decision smoke.',
);

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(
  `source structure patch decision packet exported: ${path.relative(repoRoot, reportPath)}`,
);
