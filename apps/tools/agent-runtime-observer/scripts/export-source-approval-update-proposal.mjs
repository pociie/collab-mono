import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);

function parseArgs(argv) {
  const options = {
    runId: defaultRunId,
    selectedDecisionId: 'keep-pending',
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
    if (arg === '--run-id') {
      options.runId = argv[index + 1] || options.runId;
      index += 1;
      continue;
    }
    if (arg.startsWith('--run-id=')) {
      options.runId = arg.split('=').slice(1).join('=');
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

const { runId, selectedDecisionId } = parseArgs(args);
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

function change(field, currentValue, proposedValue) {
  return {
    field,
    currentValue,
    proposedValue,
    changed: JSON.stringify(currentValue) !== JSON.stringify(proposedValue),
  };
}

const [approval, decisionPacket] = await Promise.all([
  readJson('source-apply-approval.json'),
  readJson('source-approval-decision-packet.json'),
]);

assert(
  approval.schemaVersion === 'source-apply-approval/v1',
  'source-apply-approval.json must use source-apply-approval/v1.',
);
assert(
  decisionPacket.schemaVersion === 'source-approval-decision-packet/v1',
  'source-approval-decision-packet.json must use source-approval-decision-packet/v1.',
);
assert(
  decisionPacket.sourceApprovalId === approval.id,
  'Decision packet must reference the approval packet.',
);
assert(
  decisionPacket.sourcePatchPlanId === approval.sourcePatchPlanId,
  'Decision packet and approval must reference the same source patch plan.',
);
assert(approval.runId === runId, 'Approval must reference the current run id.');

const selectedDecision = decisionPacket.availableDecisions.find(
  decision => decision.id === selectedDecisionId,
);
assert(selectedDecision, `Unknown approval decision: ${selectedDecisionId}`);
assert(
  selectedDecision.allowed,
  `Selected approval decision is not allowed: ${selectedDecisionId}`,
);
assert(
  selectedDecision.requiresManualCoordinatorAction,
  'Selected approval decision must require manual coordinator action.',
);
assert(
  selectedDecision.writesSource === false,
  'Selected approval decision must not write source.',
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
  notes: [...approval.notes, `Proposed decision: ${selectedDecision.id}.`, selectedDecision.reason],
};

const report = {
  schemaVersion: 'source-approval-update-proposal/v1',
  id: `source-approval-update-proposal-${selectedDecision.id}`,
  runId,
  generatedAt: new Date().toISOString(),
  sourceApprovalId: approval.id,
  sourceApprovalDecisionPacketId: decisionPacket.id,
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
    referencesDecisionPacket:
      decisionPacket.id === 'source-approval-decision-initial-preview-scaffold',
    referencesApproval: decisionPacket.sourceApprovalId === approval.id,
    selectedDecisionAllowed: selectedDecision.allowed,
    proposalDoesNotMutateApproval:
      approval.status === decisionPacket.currentApprovalStatus &&
      JSON.stringify(approval.approvedModes) ===
        JSON.stringify(decisionPacket.currentApprovedModes),
    proposalDoesNotWriteSource: true,
    proposedApprovalReferencesSourcePatchPlan:
      proposedApproval.sourcePatchPlanId === approval.sourcePatchPlanId,
    manualApplyRequired: true,
  },
  notes: [
    'This proposal shows how source-apply-approval.json would change for the selected decision.',
    'Select decisions with either --decision=<id> or --decision <id>.',
    'The proposal does not write source-apply-approval.json.',
    'A coordinator must manually apply the proposal before destructive source apply/revert can be enabled.',
  ],
};

assert(
  report.assertions.referencesDecisionPacket,
  'Approval update proposal must reference the decision packet.',
);
assert(
  report.assertions.referencesApproval,
  'Approval update proposal must reference the approval packet.',
);
assert(
  report.assertions.selectedDecisionAllowed,
  'Approval update proposal must use an allowed decision.',
);
assert(
  report.assertions.proposalDoesNotMutateApproval,
  'Approval update proposal must not mutate approval state.',
);
assert(
  report.assertions.proposalDoesNotWriteSource,
  'Approval update proposal must not write source.',
);
assert(
  report.assertions.proposedApprovalReferencesSourcePatchPlan,
  'Proposed approval must reference the source patch plan.',
);
assert(
  report.assertions.manualApplyRequired,
  'Approval update proposal must require manual apply.',
);

const outputPath = path.join(runDir, 'source-approval-update-proposal.json');
const markdownPath = path.join(runDir, 'source-approval-update-proposal.md');

await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);

const markdown = [
  '# Source Approval Update Proposal',
  '',
  `Run: \`${report.runId}\``,
  `Selected decision: \`${report.selectedDecisionId}\``,
  `Proposal status: \`${report.proposalStatus}\``,
  `Write target: \`${report.writeTarget}\``,
  `Writes source: ${report.writesSource ? 'yes' : 'no'}`,
  `Manual apply required: ${report.requiresManualApply ? 'yes' : 'no'}`,
  '',
  '## Change Summary',
  '',
  '| Field | Changed |',
  '|---|---|',
  ...report.changeSummary.map(item => `| \`${item.field}\` | ${item.changed ? 'yes' : 'no'} |`),
  '',
  '## Notes',
  '',
  ...report.notes.map(note => `- ${note}`),
  '',
].join('\n');

await writeFile(markdownPath, markdown);

console.log(`source approval update proposal exported: ${path.relative(repoRoot, outputPath)}`);
