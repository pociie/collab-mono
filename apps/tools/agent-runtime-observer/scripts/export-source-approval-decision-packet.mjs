import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function decision(
  id,
  label,
  allowed,
  resultingStatus,
  resultingApprovedModes,
  reason,
  reviewArtifacts,
) {
  return {
    id,
    label,
    allowed,
    resultingStatus,
    resultingApprovedModes,
    requiresManualCoordinatorAction: true,
    writesSource: false,
    reason,
    reviewArtifacts,
  };
}

const [approval, readiness, sourcePlan] = await Promise.all([
  readJson('source-apply-approval.json'),
  readJson('source-approval-readiness-report.json'),
  readJson('source-patch-plan.json'),
]);

assert(
  approval.schemaVersion === 'source-apply-approval/v1',
  'source-apply-approval.json must use source-apply-approval/v1.',
);
assert(
  readiness.schemaVersion === 'source-approval-readiness-report/v1',
  'source-approval-readiness-report.json must use source-approval-readiness-report/v1.',
);
assert(
  sourcePlan.schemaVersion === 'source-patch-plan/v1',
  'source-patch-plan.json must use source-patch-plan/v1.',
);
assert(
  approval.id === readiness.sourceApprovalId,
  'Decision packet must use the same approval packet as readiness.',
);
assert(
  approval.sourcePatchPlanId === sourcePlan.id,
  'Approval must reference the source patch plan.',
);
assert(
  readiness.sourcePatchPlanId === sourcePlan.id,
  'Readiness must reference the source patch plan.',
);
assert(approval.runId === runId, 'Approval must reference the current run id.');

const evidenceReady =
  readiness.readyForCoordinatorReview &&
  readiness.failedEvidenceCount === 0 &&
  readiness.missingEvidence.length === 0;
const currentApprovalBlocked = approval.status === 'blocked' || approval.status === 'rejected';
const decisionAllowed = evidenceReady && !currentApprovalBlocked;
const packetStatus = currentApprovalBlocked
  ? 'blocked-by-current-approval-state'
  : evidenceReady
    ? 'ready-for-manual-decision'
    : 'waiting-for-evidence';
const recommendedDecision = currentApprovalBlocked
  ? 'no-decision-current-approval-blocked'
  : evidenceReady
    ? 'manual-review-required'
    : 'keep-pending-until-evidence-passes';

const reviewArtifacts = [
  ...new Set([
    ...approval.reviewArtifacts,
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-readiness-report.json',
  ]),
];

const availableDecisions = [
  decision(
    'keep-pending',
    'Keep pending',
    true,
    'pending',
    [],
    evidenceReady
      ? 'Evidence is ready, but coordinator may keep source writes blocked for more review.'
      : 'Evidence is not ready, so keeping approval pending is the only non-terminal option.',
    reviewArtifacts,
  ),
  decision(
    'approve-apply',
    'Approve apply',
    decisionAllowed,
    'approved',
    ['apply'],
    'Allows destructive source apply only after the coordinator manually updates source-apply-approval.json and uses explicit confirmation flags.',
    reviewArtifacts,
  ),
  decision(
    'approve-apply-and-revert',
    'Approve apply and revert',
    decisionAllowed,
    'approved',
    ['apply', 'revert'],
    'Allows destructive apply and revert after coordinator approval, preserving a reversible source-change path.',
    reviewArtifacts,
  ),
  decision(
    'reject',
    'Reject source apply',
    evidenceReady,
    'rejected',
    [],
    'Closes this source apply path without writing source files.',
    reviewArtifacts,
  ),
  decision(
    'block',
    'Block source apply',
    true,
    'blocked',
    [],
    'Blocks destructive source writes until a later run replaces the approval packet.',
    reviewArtifacts,
  ),
];

const report = {
  schemaVersion: 'source-approval-decision-packet/v1',
  id: 'source-approval-decision-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  sourceApprovalId: approval.id,
  sourceApprovalReadinessReportId: readiness.id,
  sourcePatchPlanId: sourcePlan.id,
  currentApprovalStatus: approval.status,
  currentApprovedModes: approval.approvedModes,
  packetStatus,
  recommendedDecision,
  availableDecisions,
  assertions: {
    referencesReadinessReport:
      readiness.id === 'source-approval-readiness-initial-preview-scaffold',
    referencesApproval: readiness.sourceApprovalId === approval.id,
    referencesSourcePatchPlan: readiness.sourcePatchPlanId === sourcePlan.id,
    readinessEvidencePassed: evidenceReady,
    decisionPacketDoesNotMutateApproval:
      approval.status === readiness.approvalStatus &&
      approval.approvedModes.join(',') === readiness.approvedModes.join(','),
    decisionPacketDoesNotWriteSource: availableDecisions.every(item => item.writesSource === false),
    approvedDecisionsRequireManualCoordinatorAction: availableDecisions
      .filter(item => item.resultingStatus === 'approved')
      .every(item => item.requiresManualCoordinatorAction),
    destructiveModesRemainUnavailableUntilApprovalChanges:
      approval.status !== 'approved' &&
      approval.approvedModes.length === 0 &&
      readiness.destructiveApplyAllowed === false &&
      readiness.destructiveRevertAllowed === false,
  },
  notes: [
    'This packet lists approval decisions but does not mutate source-apply-approval.json.',
    'Approve decisions require manual coordinator action plus explicit destructive command flags before source files can change.',
    'Dynamic runtime values remain outside approval decisions.',
  ],
};

assert(
  report.assertions.referencesReadinessReport,
  'Decision packet must reference the readiness report.',
);
assert(report.assertions.referencesApproval, 'Decision packet must reference the approval packet.');
assert(
  report.assertions.referencesSourcePatchPlan,
  'Decision packet must reference the source patch plan.',
);
assert(
  report.assertions.decisionPacketDoesNotMutateApproval,
  'Decision packet must not mutate approval state.',
);
assert(
  report.assertions.decisionPacketDoesNotWriteSource,
  'Decision packet must not write source.',
);
assert(
  report.assertions.approvedDecisionsRequireManualCoordinatorAction,
  'Approve decisions must require manual coordinator action.',
);
assert(
  report.availableDecisions.length >= 5,
  'Decision packet must expose keep, approve, reject, and block options.',
);

const outputPath = path.join(runDir, 'source-approval-decision-packet.json');
const markdownPath = path.join(runDir, 'source-approval-decision-packet.md');

await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);

const markdown = [
  '# Source Approval Decision Packet',
  '',
  `Run: \`${report.runId}\``,
  `Approval: \`${report.sourceApprovalId}\` (${report.currentApprovalStatus})`,
  `Packet status: \`${report.packetStatus}\``,
  `Recommended decision: \`${report.recommendedDecision}\``,
  '',
  '## Available Decisions',
  '',
  '| Decision | Allowed | Result | Modes |',
  '|---|---|---|---|',
  ...report.availableDecisions.map(
    item =>
      `| \`${item.id}\` | ${item.allowed ? 'yes' : 'no'} | ${item.resultingStatus} | ${item.resultingApprovedModes.join(', ') || 'none'} |`,
  ),
  '',
  '## Notes',
  '',
  ...report.notes.map(note => `- ${note}`),
  '',
].join('\n');

await writeFile(markdownPath, markdown);

console.log(`source approval decision packet exported: ${path.relative(repoRoot, outputPath)}`);
