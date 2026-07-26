import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-11-figma-settings-evidence-discovery';
const args = process.argv.slice(2);

function parseArgs(argv) {
  const options = {
    runId: defaultRunId,
    selectedDecisionId: 'keep-pending',
    exportProposal: false,
  };
  const positional = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--decision') {
      options.selectedDecisionId = argv[index + 1] || options.selectedDecisionId;
      index += 1;
      continue;
    }
    if (arg.startsWith('--decision=')) {
      options.selectedDecisionId = arg.split('=').slice(1).join('=');
      continue;
    }
    if (arg === '--with-proposal') {
      options.exportProposal = true;
      continue;
    }
    if (!arg.startsWith('--')) {
      positional.push(arg);
    }
  }

  if (positional.length > 0) {
    options.runId = positional[0];
  }

  return options;
}

const { runId, selectedDecisionId, exportProposal } = parseArgs(args);
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const approvalArtifactPath = `resources/artifacts/design-editor/runs/${runId}/source-apply-approval.json`;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function evidence(id, status, artifact, summary) {
  return { id, status, artifact, summary };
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
    mutatesApproval: false,
    reason,
    reviewArtifacts,
  };
}

function change(field, currentValue, proposedValue) {
  return {
    field,
    currentValue,
    proposedValue,
    changed: JSON.stringify(currentValue) !== JSON.stringify(proposedValue),
  };
}

const [
  approval,
  sourcePlan,
  sourceApplyWorkPackets,
  sourceApplyWorkReport,
  postApplyReadiness,
  planCompletionAudit,
] = await Promise.all([
  readJson('source-apply-approval.json'),
  readJson('source-patch-plan.json'),
  readJson('source-apply-work-packets.json'),
  readJson('source-apply-work-report.json'),
  readJson('post-apply-visual-validation-readiness.json'),
  readJson('plan-completion-audit.json'),
]);

assert(
  approval.schemaVersion === 'source-apply-approval/v1',
  'source-apply-approval.json must use source-apply-approval/v1.',
);
assert(
  sourcePlan.schemaVersion === 'source-patch-plan/v1',
  'source-patch-plan.json must use source-patch-plan/v1.',
);
assert(
  sourceApplyWorkPackets.schemaVersion === 'source-apply-work-packets/v1',
  'source-apply-work-packets.json must use source-apply-work-packets/v1.',
);
assert(
  sourceApplyWorkReport.schemaVersion === 'source-apply-work-report/v1',
  'source-apply-work-report.json must use source-apply-work-report/v1.',
);
assert(
  postApplyReadiness.schemaVersion === 'post-apply-visual-validation-readiness/v1',
  'post-apply-visual-validation-readiness.json must use post-apply-visual-validation-readiness/v1.',
);
assert(
  planCompletionAudit.schemaVersion === 'plan-completion-audit/v1',
  'plan-completion-audit.json must use plan-completion-audit/v1.',
);
assert(approval.runId === runId, 'Approval must reference the current run id.');
assert(
  sourcePlan.id === approval.sourcePatchPlanId,
  'Approval must reference the source patch plan.',
);
assert(
  sourceApplyWorkPackets.sourcePatchPlanId === sourcePlan.id,
  'Source apply work packets must reference the source patch plan.',
);
assert(
  sourceApplyWorkPackets.sourceApprovalId === approval.id,
  'Source apply work packets must reference the approval packet.',
);
assert(
  sourceApplyWorkReport.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
  'Source apply work report must reference the work packet bundle.',
);
assert(
  sourceApplyWorkReport.sourceApprovalId === approval.id,
  'Source apply work report must reference the approval packet.',
);
assert(
  postApplyReadiness.runId === runId,
  'Post-apply readiness must reference the current run id.',
);

const sourcePlanReady =
  sourcePlan.status === 'planned' &&
  sourcePlan.writeScopes?.length > 0 &&
  sourcePlan.cssVariableOperations?.length > 0 &&
  sourcePlan.cssVariableOperations.every(operation =>
    sourcePlan.writeScopes.includes(operation.targetFile),
  );
const workPacketsReady =
  sourceApplyWorkPackets.packets?.length > 0 &&
  sourceApplyWorkPackets.assertions?.allPacketsReferenceSourcePatchPlan === true &&
  sourceApplyWorkPackets.assertions?.allPacketsReferenceApproval === true &&
  sourceApplyWorkPackets.assertions?.allPacketsPreserveDynamicData === true &&
  sourceApplyWorkPackets.packets.every(
    packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
  );
const approvalPending = approval.status === 'pending';
const sourceApplyApproved =
  approval.status === 'approved' && approval.approvedModes.includes('apply');
const dryRunReady =
  sourceApplyWorkReport.mode === 'dry-run' &&
  sourceApplyWorkReport.status === 'blocked-pending-approval' &&
  sourceApplyWorkReport.destructiveWriteRequested === false &&
  sourceApplyWorkReport.destructiveWriteAllowed === false &&
  sourceApplyWorkReport.assertions?.allPacketOperationsResolveCssVariables === true &&
  sourceApplyWorkReport.assertions?.dynamicDataPreserved === true &&
  sourceApplyWorkReport.operationCount ===
    sourceApplyWorkPackets.packets.reduce(
      (total, packet) => total + packet.sourceOperations.length,
      0,
    );
const sourceApplyWorkComplete =
  sourceApplyApproved &&
  sourceApplyWorkReport.mode === 'apply' &&
  sourceApplyWorkReport.status === 'pass' &&
  sourceApplyWorkReport.destructiveWriteRequested === true &&
  sourceApplyWorkReport.destructiveWriteAllowed === true &&
  sourceApplyWorkReport.assertions?.allPacketOperationsResolveCssVariables === true &&
  sourceApplyWorkReport.assertions?.dynamicDataPreserved === true &&
  sourceApplyWorkReport.operationCount ===
    sourceApplyWorkPackets.packets.reduce(
      (total, packet) => total + packet.sourceOperations.length,
      0,
    );
const readinessNamesApprovalAsNext =
  postApplyReadiness.nextActions?.some(
    action => action.id === 'coordinator-approve-current-run-source-apply',
  ) === true;
const readinessComplete =
  postApplyReadiness.status === 'ready' &&
  postApplyReadiness.missingArtifacts?.length === 0 &&
  postApplyReadiness.nextActions?.length === 0;
const completionStillNeedsPostApplyVisualEvidence =
  planCompletionAudit.status === 'partial' &&
  planCompletionAudit.criteria?.some(
    criterion =>
      criterion.id === 'live-non-reverted-post-apply-visual-audit' &&
      criterion.status === 'pending',
  );
const completionComplete =
  planCompletionAudit.status === 'complete' &&
  planCompletionAudit.criteria?.some(
    criterion =>
      criterion.id === 'live-non-reverted-post-apply-visual-audit' &&
      criterion.status === 'achieved',
  );
const sourceApplyWorkEvidenceReady = approvalPending ? dryRunReady : sourceApplyWorkComplete;
const readinessEvidenceReady = approvalPending ? readinessNamesApprovalAsNext : readinessComplete;
const completionEvidenceReady = approvalPending
  ? completionStillNeedsPostApplyVisualEvidence
  : completionComplete;

const preApplyEvidence = [
  evidence(
    'source-patch-plan-ready',
    sourcePlanReady ? 'pass' : 'fail',
    'source-patch-plan.json',
    'Source patch plan is planned, has bounded write scopes, and every operation targets a declared write scope.',
  ),
  evidence(
    'source-apply-work-packets-ready',
    workPacketsReady ? 'pass' : 'fail',
    'source-apply-work-packets.json',
    'Source apply work packets reference the current plan and approval packet while preserving runtime data.',
  ),
  evidence(
    'source-apply-work-dry-run-ready',
    sourceApplyWorkEvidenceReady ? 'pass' : 'fail',
    'source-apply-work-report.json',
    approvalPending
      ? 'Dry-run resolves every CSS variable operation and proves no destructive write is allowed while approval is pending.'
      : 'Approved source apply resolves every CSS variable operation and records the bounded source apply result.',
  ),
  evidence(
    'post-apply-readiness-names-approval-next',
    readinessEvidenceReady ? 'pass' : 'fail',
    'post-apply-visual-validation-readiness.json',
    approvalPending
      ? 'Post-apply readiness identifies coordinator approval as the next required action.'
      : 'Post-apply readiness has no missing artifacts or next actions after approved source apply and visual validation.',
  ),
  evidence(
    'completion-audit-awaits-post-apply-visual-evidence',
    completionEvidenceReady ? 'pass' : 'fail',
    'plan-completion-audit.json',
    approvalPending
      ? 'Completion audit remains partial only for non-reverted post-apply visual evidence.'
      : 'Completion audit records the non-reverted post-apply visual evidence as achieved.',
  ),
];

const preApplyEvidenceReady = preApplyEvidence.every(item => item.status === 'pass');
const currentApprovalBlocked = approval.status === 'blocked' || approval.status === 'rejected';
const decisionAllowed = preApplyEvidenceReady && approvalPending;
const packetStatus = currentApprovalBlocked
  ? 'blocked-by-current-approval-state'
  : sourceApplyWorkComplete && completionComplete
    ? 'post-apply-complete'
    : sourceApplyApproved
      ? 'approved-ready-for-source-apply'
      : preApplyEvidenceReady
        ? 'ready-for-manual-decision'
        : 'waiting-for-evidence';
const recommendedDecision = currentApprovalBlocked
  ? 'no-decision-current-approval-blocked'
  : sourceApplyWorkComplete && completionComplete
    ? 'no-action-post-apply-complete'
    : sourceApplyApproved
      ? 'run-approved-source-apply'
      : preApplyEvidenceReady
        ? 'manual-review-required'
        : 'keep-pending-until-evidence-passes';

const reviewArtifacts = [
  ...new Set([
    ...(approval.reviewArtifacts || []),
    `resources/artifacts/design-editor/runs/${runId}/source-apply-work-report.json`,
    `resources/artifacts/design-editor/runs/${runId}/current-source-apply-approval-decision-packet.json`,
  ]),
];

const availableDecisions = [
  decision(
    'keep-pending',
    'Keep pending',
    true,
    'pending',
    [],
    preApplyEvidenceReady
      ? 'Pre-apply evidence is ready, but the coordinator may keep source writes blocked for more review.'
      : 'Pre-apply evidence is not ready, so keeping approval pending is the only non-terminal option.',
    reviewArtifacts,
  ),
  decision(
    'approve-apply',
    'Approve apply',
    decisionAllowed,
    'approved',
    ['apply'],
    'Allows the bounded source apply command after the coordinator explicitly applies the approval metadata and uses confirmation flags.',
    reviewArtifacts,
  ),
  decision(
    'approve-apply-and-revert',
    'Approve apply and revert',
    decisionAllowed,
    'approved',
    ['apply', 'revert'],
    'Allows bounded source apply and later revert after coordinator approval, preserving a reversible post-apply visual audit path.',
    reviewArtifacts,
  ),
  decision(
    'reject',
    'Reject source apply',
    true,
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
  schemaVersion: 'current-source-apply-approval-decision-packet/v1',
  id: `current-source-apply-approval-decision-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  sourceApprovalId: approval.id,
  sourcePatchPlanId: sourcePlan.id,
  sourceApplyWorkPacketsId: sourceApplyWorkPackets.id,
  sourceApplyWorkReportId: sourceApplyWorkReport.id,
  postApplyVisualValidationReadinessId: postApplyReadiness.id,
  currentApprovalStatus: approval.status,
  currentApprovedModes: approval.approvedModes,
  packetStatus,
  recommendedDecision,
  preApplyEvidence,
  availableDecisions,
  assertions: {
    referencesApproval: sourceApplyWorkPackets.sourceApprovalId === approval.id,
    referencesSourcePatchPlan: approval.sourcePatchPlanId === sourcePlan.id,
    referencesSourceApplyWork:
      sourceApplyWorkReport.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
    referencesPostApplyReadiness: postApplyReadiness.runId === runId,
    preApplyEvidenceReady,
    decisionPacketDoesNotMutateApproval: approval.status === sourceApplyWorkReport.approvalStatus,
    decisionPacketDoesNotWriteSource: availableDecisions.every(item => item.writesSource === false),
    approvedDecisionsRequireManualCoordinatorAction: availableDecisions
      .filter(item => item.resultingStatus === 'approved')
      .every(item => item.requiresManualCoordinatorAction),
    destructiveModesRemainUnavailableUntilApprovalChanges: approvalPending
      ? approval.approvedModes.length === 0 &&
        sourceApplyWorkReport.destructiveWriteAllowed === false
      : sourceApplyApproved && sourceApplyWorkReport.destructiveWriteAllowed === true,
    postApplyVisualEvidenceStillRequired: completionStillNeedsPostApplyVisualEvidence,
  },
  notes: [
    approvalPending
      ? 'This packet supports the current Figma settings run, where source apply approval must happen before non-reverted post-apply visual evidence can be captured.'
      : 'This packet records the current Figma settings run after approval and source apply evidence have been captured.',
    'It lists coordinator decisions but does not mutate source-apply-approval.json.',
    approvalPending
      ? 'Approve decisions still require an explicit approval metadata apply step before destructive source apply can run.'
      : 'Approval decisions are no longer offered for apply because the current approval artifact is already approved.',
    'Runtime module values, metric values, event text, chart points, workspace data, and alert counts remain outside the approval decision.',
  ],
};

assert(report.assertions.referencesApproval, 'Decision packet must reference approval.');
assert(
  report.assertions.referencesSourcePatchPlan,
  'Decision packet must reference source patch plan.',
);
assert(
  report.assertions.referencesSourceApplyWork,
  'Decision packet must reference source apply work.',
);
assert(
  report.assertions.referencesPostApplyReadiness,
  'Decision packet must reference post-apply readiness.',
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
  'Approved decisions must require manual coordinator action.',
);
assert(
  report.assertions.destructiveModesRemainUnavailableUntilApprovalChanges,
  'Destructive modes must remain unavailable until approval changes.',
);

const decisionOutputPath = path.join(runDir, 'current-source-apply-approval-decision-packet.json');
const decisionMarkdownPath = path.join(runDir, 'current-source-apply-approval-decision-packet.md');
await writeFile(decisionOutputPath, `${JSON.stringify(report, null, 2)}\n`);

const decisionMarkdown = [
  '# Current Source Apply Approval Decision Packet',
  '',
  `Run: \`${report.runId}\``,
  `Approval: \`${report.sourceApprovalId}\` (${report.currentApprovalStatus})`,
  `Packet status: \`${report.packetStatus}\``,
  `Recommended decision: \`${report.recommendedDecision}\``,
  '',
  '## Pre-Apply Evidence',
  '',
  '| Evidence | Status | Artifact |',
  '|---|---|---|',
  ...report.preApplyEvidence.map(
    item => `| \`${item.id}\` | ${item.status} | \`${item.artifact}\` |`,
  ),
  '',
  '## Available Decisions',
  '',
  '| Decision | Allowed | Result | Modes | Writes Source | Mutates Approval |',
  '|---|---|---|---|---|---|',
  ...report.availableDecisions.map(
    item =>
      `| \`${item.id}\` | ${item.allowed ? 'yes' : 'no'} | ${item.resultingStatus} | ${item.resultingApprovedModes.join(', ') || 'none'} | ${item.writesSource ? 'yes' : 'no'} | ${item.mutatesApproval ? 'yes' : 'no'} |`,
  ),
  '',
  '## Notes',
  '',
  ...report.notes.map(note => `- ${note}`),
  '',
].join('\n');
await writeFile(decisionMarkdownPath, decisionMarkdown);

if (exportProposal) {
  const selectedDecision = report.availableDecisions.find(item => item.id === selectedDecisionId);
  assert(selectedDecision, `Unknown approval decision: ${selectedDecisionId}`);
  assert(
    selectedDecision.allowed,
    `Selected approval decision is not allowed: ${selectedDecisionId}`,
  );
  assert(
    selectedDecision.requiresManualCoordinatorAction,
    'Selected decision must require manual coordinator action.',
  );

  const proposedApproval = {
    ...approval,
    status: selectedDecision.resultingStatus,
    approvedModes: selectedDecision.resultingApprovedModes,
    reviewedAt:
      selectedDecision.resultingStatus === 'pending'
        ? approval.reviewedAt
        : 'manual-coordinator-review-required',
    reviewArtifacts: [...new Set(selectedDecision.reviewArtifacts)],
    notes: [
      ...approval.notes,
      `Proposed decision: ${selectedDecision.id}.`,
      selectedDecision.reason,
    ],
  };
  const proposal = {
    schemaVersion: 'source-approval-update-proposal/v1',
    id: `source-approval-update-proposal-${selectedDecision.id}`,
    runId,
    generatedAt: new Date().toISOString(),
    sourceApprovalId: approval.id,
    sourceApprovalDecisionPacketId: report.id,
    sourcePatchPlanId: approval.sourcePatchPlanId,
    selectedDecisionId: selectedDecision.id,
    proposalStatus: 'draft',
    writeTarget: approvalArtifactPath,
    currentApproval: approval,
    proposedApproval,
    changeSummary: [
      change('status', approval.status, proposedApproval.status),
      change('approvedModes', approval.approvedModes, proposedApproval.approvedModes),
      change('reviewedAt', approval.reviewedAt, proposedApproval.reviewedAt),
      change('reviewArtifacts', approval.reviewArtifacts, proposedApproval.reviewArtifacts),
      change('notes', approval.notes, proposedApproval.notes),
    ],
    requiresManualApply: true,
    writesSource: false,
    assertions: {
      referencesDecisionPacket: true,
      referencesApproval: report.sourceApprovalId === approval.id,
      selectedDecisionAllowed: selectedDecision.allowed,
      proposalDoesNotMutateApproval:
        approval.status === report.currentApprovalStatus &&
        JSON.stringify(approval.approvedModes) === JSON.stringify(report.currentApprovedModes),
      proposalDoesNotWriteSource: true,
      proposedApprovalReferencesSourcePatchPlan:
        proposedApproval.sourcePatchPlanId === approval.sourcePatchPlanId,
      manualApplyRequired: true,
    },
    notes: [
      'This proposal shows how source-apply-approval.json would change for the selected current-run decision.',
      'The proposal does not write source-apply-approval.json.',
      'A coordinator must apply the proposal before destructive source apply/revert can be enabled.',
    ],
  };

  assert(proposal.assertions.referencesApproval, 'Proposal must reference approval.');
  assert(proposal.assertions.selectedDecisionAllowed, 'Proposal must use an allowed decision.');
  assert(
    proposal.assertions.proposalDoesNotMutateApproval,
    'Proposal must not mutate approval state.',
  );
  assert(proposal.assertions.proposalDoesNotWriteSource, 'Proposal must not write source.');
  assert(
    proposal.assertions.proposedApprovalReferencesSourcePatchPlan,
    'Proposal must preserve source patch plan.',
  );
  assert(proposal.assertions.manualApplyRequired, 'Proposal must require manual apply.');

  const proposalOutputPath = path.join(runDir, 'source-approval-update-proposal.json');
  const proposalMarkdownPath = path.join(runDir, 'source-approval-update-proposal.md');
  await writeFile(proposalOutputPath, `${JSON.stringify(proposal, null, 2)}\n`);

  const proposalMarkdown = [
    '# Source Approval Update Proposal',
    '',
    `Run: \`${proposal.runId}\``,
    `Selected decision: \`${proposal.selectedDecisionId}\``,
    `Proposal status: \`${proposal.proposalStatus}\``,
    `Write target: \`${proposal.writeTarget}\``,
    `Writes source: ${proposal.writesSource ? 'yes' : 'no'}`,
    `Manual apply required: ${proposal.requiresManualApply ? 'yes' : 'no'}`,
    '',
    '## Change Summary',
    '',
    '| Field | Changed |',
    '|---|---|',
    ...proposal.changeSummary.map(item => `| \`${item.field}\` | ${item.changed ? 'yes' : 'no'} |`),
    '',
    '## Notes',
    '',
    ...proposal.notes.map(note => `- ${note}`),
    '',
  ].join('\n');
  await writeFile(proposalMarkdownPath, proposalMarkdown);
}

console.log(
  `current source apply approval decision exported: ${path.relative(repoRoot, decisionOutputPath)}`,
);
if (exportProposal) {
  console.log(`source approval update proposal exported for decision ${selectedDecisionId}`);
}
