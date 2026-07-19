import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const patchDecisionPath = path.join(evidenceRunDir, 'source-structure-patch-decision-packet.json');
const patchProposalPath = path.join(evidenceRunDir, 'source-structure-patch-proposal.json');
const reportPath = path.join(evidenceRunDir, 'source-structure-apply-plan.json');
const selectedDetailFile =
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx';
const selectedDetailPath = path.join(repoRoot, selectedDetailFile);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

await mkdir(evidenceRunDir, { recursive: true });

const [decisionPacket, patchProposal, sourceBefore] = await Promise.all([
  readFile(patchDecisionPath, 'utf8').then(JSON.parse),
  readFile(patchProposalPath, 'utf8').then(JSON.parse),
  readFile(selectedDetailPath, 'utf8'),
]);

assert(
  decisionPacket.schemaVersion === 'design-editor/source-structure-patch-decision-packet/v1',
  'Patch decision must use design-editor/source-structure-patch-decision-packet/v1.',
);
assert(
  patchProposal.schemaVersion === 'design-editor/source-structure-patch-proposal/v1',
  'Patch proposal must use design-editor/source-structure-patch-proposal/v1.',
);
assert(
  decisionPacket.sourceStructurePatchProposalId === patchProposal.id,
  'Apply plan inputs must reference the same patch proposal.',
);
assert(decisionPacket.runId === evidenceRunId, 'Patch decision must belong to the evidence run.');
assert(patchProposal.runId === evidenceRunId, 'Patch proposal must belong to the evidence run.');

const approveDecision = decisionPacket.availableDecisions.find(
  item => item.id === 'approve-source-structure-patch-text',
);
const approveDecisionAvailable = Boolean(
  approveDecision &&
  approveDecision.allowed &&
  approveDecision.acknowledgesRuntimeExpressionImpact &&
  approveDecision.resultingNextPacket === 'source-structure-apply-plan',
);
const canPlan =
  decisionPacket.packetStatus === 'ready-for-manual-decision' &&
  decisionPacket.assertions.exactPatchEvidencePassed &&
  decisionPacket.assertions.approvedDecisionDoesNotCreateSourceApplyPacket &&
  patchProposal.assertions.allProposalsHaveRevertSnippet &&
  approveDecisionAvailable;

const plannedActions = canPlan
  ? patchProposal.proposals.map(proposal => ({
      id: `source-structure-apply-action-${proposal.operationId}`,
      proposalId: proposal.id,
      targetFile: proposal.targetFile,
      lineStart: proposal.lineStart,
      lineEnd: proposal.lineEnd,
      beforeSnippet: proposal.beforeSnippet,
      afterSnippet: proposal.afterSnippet,
      revertSnippet: proposal.revertSnippet,
      applyCommand: `source-structure apply ${proposal.id}`,
      revertCommand: `source-structure revert ${proposal.id}`,
      blockedCommands: [
        `source-structure apply ${proposal.id} --write-source`,
        `source-structure revert ${proposal.id} --write-source`,
      ],
      requiredApprovalEvidence: [
        `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-patch-decision-packet.json`,
        `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-patch-proposal.json`,
        `resources/artifacts/design-editor/runs/${evidenceRunId}/source-structure-artifacts-schema-validation-report.json`,
      ],
      runtimeExpressionAcknowledgementRequired: proposal.requiresDynamicDataAcknowledgement,
      dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target',
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
    }))
  : [];

const report = {
  schemaVersion: 'design-editor/source-structure-apply-plan/v1',
  id: `source-structure-apply-plan-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt: new Date().toISOString(),
  sourceStructurePatchDecisionPacketId: decisionPacket.id,
  sourceStructurePatchProposalId: patchProposal.id,
  status: canPlan ? 'requires-explicit-approval' : 'blocked-by-decision',
  selectedDecisionId: canPlan ? 'approve-source-structure-patch-text' : null,
  sourceApplyAllowed: false,
  writesSource: false,
  mutatesSourceApplyWork: false,
  createsSourceApplyPacket: false,
  plannedActions,
  summary: {
    actionCount: plannedActions.length,
    blockedCommandCount: plannedActions.reduce(
      (total, action) => total + action.blockedCommands.length,
      0,
    ),
    sourceWriteCount: 0,
  },
  assertions: {
    referencesPatchDecisionPacket:
      decisionPacket.sourceStructurePatchProposalId === patchProposal.id,
    referencesPatchProposal:
      patchProposal.schemaVersion === 'design-editor/source-structure-patch-proposal/v1',
    approveDecisionAvailable,
    noSourceWrites: plannedActions.every(action => action.writesSource === false),
    noSourceApplyWorkMutation: plannedActions.every(
      action => action.mutatesSourceApplyWork === false,
    ),
    noSourceApplyPacketCreated: true,
    allCommandsRemainBlocked: plannedActions.every(action => action.blockedCommands.length >= 2),
    allActionsHaveRevertSnippet: plannedActions.every(action => action.revertSnippet.length > 0),
    runtimeExpressionImpactAcknowledgedByDecision:
      !patchProposal.proposals.some(proposal => proposal.requiresDynamicDataAcknowledgement) ||
      Boolean(approveDecision?.acknowledgesRuntimeExpressionImpact),
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports a non-executable source-structure apply plan.',
    'Apply and revert command shapes remain blocked; the plan creates no source apply packet and writes no source.',
    'A future explicit approval/apply packet must re-check snippets before any destructive write.',
  ],
};

assert(
  report.status === 'requires-explicit-approval',
  'Apply plan should require explicit approval for this evidence run.',
);
assert(report.plannedActions.length === 1, 'Apply plan should contain one planned action.');
assert(
  report.plannedActions[0].blockedCommands.length === 2,
  'Apply and revert command shapes must remain blocked.',
);
assert(
  report.plannedActions[0].beforeSnippet.includes('props.module.recommendedAction'),
  'Apply plan must retain runtime expression impact evidence.',
);
assert(
  report.plannedActions[0].revertSnippet === report.plannedActions[0].beforeSnippet,
  'Apply plan must retain matching revert snippet.',
);
assert(report.sourceApplyAllowed === false, 'Apply plan must not allow source apply.');
assert(report.writesSource === false, 'Apply plan must not write source.');
assert(report.mutatesSourceApplyWork === false, 'Apply plan must not mutate source apply work.');
assert(
  report.createsSourceApplyPacket === false,
  'Apply plan must not create source apply packets.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure apply plan smoke.',
);

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`source structure apply plan exported: ${path.relative(repoRoot, reportPath)}`);
