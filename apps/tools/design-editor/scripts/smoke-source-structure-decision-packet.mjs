import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const sourceStructurePacketPath = path.join(evidenceRunDir, 'source-structure-packet.json');
const reportPath = path.join(evidenceRunDir, 'source-structure-decision-packet.json');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function decision(
  id,
  label,
  allowed,
  resultingStatus,
  resultingNextPacket,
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
    writesSource: false,
    mutatesSourceApplyWork: false,
    createsSourceOperations: false,
    reason,
    reviewArtifacts,
  };
}

await mkdir(evidenceRunDir, { recursive: true });

const sourceStructurePacket = JSON.parse(await readFile(sourceStructurePacketPath, 'utf8'));
assert(
  sourceStructurePacket.schemaVersion === 'design-editor/source-structure-packet/v1',
  'source-structure-packet.json must use design-editor/source-structure-packet/v1.',
);
assert(
  sourceStructurePacket.runId === evidenceRunId,
  'Source structure packet must belong to the evidence run.',
);
assert(
  sourceStructurePacket.sourceApplyAllowed === false,
  'Source structure packet must not allow source apply.',
);
assert(
  sourceStructurePacket.writesSource === false,
  'Source structure packet must not write source.',
);
assert(
  sourceStructurePacket.assertions?.noSourceOperationsExposed === true,
  'Source structure packet must expose no source operations.',
);
assert(
  sourceStructurePacket.assertions?.sourceApplyRemainsApprovalGated === true,
  'Source apply must remain approval-gated.',
);

const sourceStructureEvidencePassed =
  sourceStructurePacket.assertions.allRecordsHaveAnchorEvidence === true &&
  sourceStructurePacket.assertions.noSourceOperationsExposed === true &&
  sourceStructurePacket.assertions.sourceApplyRemainsApprovalGated === true;
const reviewArtifacts = [
  `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-packet.json`,
  `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-map.json`,
  `resources/artifacts/design-editor/runs/${evidenceRunId}/structural-proposal-review-smoke.json`,
];
const availableDecisions = [
  decision(
    'approve-source-structure-mapping',
    'Approve mapping for operation planning',
    sourceStructureEvidencePassed,
    'approved-for-operation-planning',
    'source-structure-operation-plan',
    sourceStructureEvidencePassed
      ? 'Coordinator may approve the mapping evidence so a later packet can draft concrete React/source operations and a revert plan.'
      : 'Anchor evidence is not strong enough to open source operation planning.',
    reviewArtifacts,
  ),
  decision(
    'defer-source-structure-mapping',
    'Defer for more anchor evidence',
    true,
    'deferred',
    'source-structure-evidence-task',
    'Keeps the structural request open while more selector/source evidence is collected.',
    reviewArtifacts,
  ),
  decision(
    'reject-source-structure-mapping',
    'Reject structure mapping',
    true,
    'rejected',
    'none',
    'Closes this structural mapping request without writing source or generating source operations.',
    reviewArtifacts,
  ),
];

const report = {
  schemaVersion: 'design-editor/source-structure-decision-packet/v1',
  id: `source-structure-decision-packet-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt: new Date().toISOString(),
  sourceStructurePacketId: sourceStructurePacket.id,
  packetStatus: sourceStructureEvidencePassed
    ? 'ready-for-manual-decision'
    : 'blocked-missing-anchor-evidence',
  recommendedDecision: sourceStructureEvidencePassed
    ? 'manual-review-required'
    : 'defer-until-anchor-evidence-passes',
  availableDecisions,
  assertions: {
    referencesSourceStructurePacket:
      sourceStructurePacket.id === `source-structure-packet-${evidenceRunId}`,
    sourceStructureEvidencePassed,
    decisionPacketDoesNotWriteSource: availableDecisions.every(item => item.writesSource === false),
    decisionPacketDoesNotMutateSourceApplyWork: availableDecisions.every(
      item => item.mutatesSourceApplyWork === false,
    ),
    approvedDecisionDoesNotCreateSourceOperations: availableDecisions
      .filter(item => item.resultingStatus === 'approved-for-operation-planning')
      .every(item => item.createsSourceOperations === false),
    approvedDecisionRequiresManualCoordinatorAction: availableDecisions
      .filter(item => item.resultingStatus === 'approved-for-operation-planning')
      .every(item => item.requiresManualCoordinatorAction),
  },
  notes: [
    'This decision packet lists coordinator choices for source structure mapping.',
    'Approve decisions only open a later operation-plan packet; they do not create source operations.',
    'Source writes and source-apply-work mutation remain blocked until a future operation plan, revert plan, and approval gate exist.',
  ],
};

assert(
  report.assertions.referencesSourceStructurePacket,
  'Decision packet must reference the current source structure packet.',
);
assert(
  report.assertions.sourceStructureEvidencePassed,
  'The evidence-run source structure decision should have passed anchor evidence.',
);
assert(
  report.assertions.decisionPacketDoesNotWriteSource,
  'Decision packet must not write source.',
);
assert(
  report.assertions.decisionPacketDoesNotMutateSourceApplyWork,
  'Decision packet must not mutate source apply work.',
);
assert(
  report.assertions.approvedDecisionDoesNotCreateSourceOperations,
  'Approve decisions must not create source operations.',
);
assert(
  report.assertions.approvedDecisionRequiresManualCoordinatorAction,
  'Approve decisions must require manual coordinator action.',
);
assert(
  report.availableDecisions.length === 3,
  'Decision packet must expose approve, defer, and reject options.',
);
assert(
  report.availableDecisions.find(item => item.id === 'approve-source-structure-mapping')
    ?.allowed === true,
  'Approve mapping should be allowed for this high-confidence anchor packet.',
);

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`source structure decision packet exported: ${path.relative(repoRoot, reportPath)}`);
