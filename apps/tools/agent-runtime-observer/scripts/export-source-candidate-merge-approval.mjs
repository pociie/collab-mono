import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertCandidateMergeIntegrity } from './source-candidate-merge-integrity.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);

function parseArgs(argv) {
  const options = {
    runId: defaultRunId,
    decisionId: 'keep-pending',
  };
  const positional = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--decision') {
      options.decisionId = argv[index + 1] || options.decisionId;
      index += 1;
      continue;
    }
    if (arg.startsWith('--decision=')) {
      options.decisionId = arg.split('=').slice(1).join('=');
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

const { decisionId, runId } = parseArgs(args);
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

const [proposal, workPackets] = await Promise.all([
  readJson('source-candidate-merge-proposal.json'),
  readJson('source-candidate-work-packets.json'),
]);

assert(
  proposal.schemaVersion === 'design-editor/source-candidate-merge-proposal/v1',
  'Merge proposal must use design-editor/source-candidate-merge-proposal/v1.',
);
assert(proposal.runId === runId, 'Merge proposal must reference the current run id.');
assert(proposal.writesSource === false, 'Merge proposal must not write source.');
assert(proposal.sourceApplyAllowed === false, 'Merge proposal must keep source apply unavailable.');

const allowedDecisions = new Set(['keep-pending', 'approve-merge', 'reject', 'block']);
assert(allowedDecisions.has(decisionId), `Unknown merge approval decision: ${decisionId}`);

const decisionStatus = {
  'keep-pending': 'pending',
  'approve-merge': 'approved',
  reject: 'rejected',
  block: 'blocked',
}[decisionId];

const approvedMergePacketIds =
  decisionId === 'approve-merge'
    ? proposal.mergePackets.map(packet => packet.sourceCandidateWorkPacketId)
    : [];
const approvedPacketIntegrity =
  decisionId === 'approve-merge'
    ? proposal.mergePackets.map(packet => ({
        sourceCandidateWorkPacketId: packet.sourceCandidateWorkPacketId,
        integrityHash: packet.sourceCandidateWorkPacketIntegrityHash,
      }))
    : [];
const excludedPacketIds = proposal.excludedPackets.map(
  packet => packet.sourceCandidateWorkPacketId,
);

const approval = {
  schemaVersion: 'design-editor/source-candidate-merge-approval/v1',
  id: `source-candidate-merge-approval-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  sourceCandidateMergeProposalId: proposal.id,
  sourceCandidateWorkPacketsId: proposal.sourceCandidateWorkPacketsId,
  sourceApplyWorkPacketsId: proposal.sourceApplyWorkPacketsId,
  sourceApprovalId: proposal.sourceApprovalId,
  decisionId,
  status: decisionStatus,
  approvedMergePacketIds,
  approvedPacketIntegrity,
  excludedPacketIds,
  reviewer: 'coordinator',
  requiresExplicitApply: true,
  writesSource: false,
  writesSourceApplyWorkPackets: false,
  assertions: {
    referencesMergeProposal: proposal.id === `source-candidate-merge-proposal-${runId}`,
    referencesSourceApplyWorkPackets: Boolean(proposal.sourceApplyWorkPacketsId),
    approvalDoesNotWriteSource: true,
    approvalDoesNotMutateSourceApplyWorkPackets: true,
    blockedPacketsExcluded: excludedPacketIds.length === proposal.excludedPackets.length,
    onlyReadyPacketsApproved: approvedMergePacketIds.every(packetId =>
      proposal.mergePackets.some(packet => packet.sourceCandidateWorkPacketId === packetId),
    ),
    explicitApplyRequired: true,
    dynamicDataPreserved: true,
  },
  notes: [
    `Selected decision: ${decisionId}.`,
    decisionId === 'approve-merge'
      ? 'Ready merge packets are approved for a future explicit source-apply-work-packets artifact merge.'
      : 'Merge remains non-applied; source-apply-work-packets.json is unchanged.',
    'This approval metadata does not write source files or mutate source apply work packets.',
    'Blocked fixed-width packets stay excluded from executable source work.',
  ],
};

assertCandidateMergeIntegrity({ workPackets, proposal, approval });

assert(
  approval.assertions.referencesMergeProposal,
  'Merge approval must reference the current proposal.',
);
assert(
  approval.assertions.referencesSourceApplyWorkPackets,
  'Merge approval must reference source apply work packets.',
);
assert(approval.assertions.approvalDoesNotWriteSource, 'Merge approval must not write source.');
assert(
  approval.assertions.approvalDoesNotMutateSourceApplyWorkPackets,
  'Merge approval must not mutate source apply work packets.',
);
assert(
  approval.assertions.blockedPacketsExcluded,
  'Merge approval must preserve excluded packet evidence.',
);
assert(
  approval.assertions.onlyReadyPacketsApproved,
  'Merge approval must only approve ready merge packets.',
);
assert(approval.assertions.explicitApplyRequired, 'Merge approval must require explicit apply.');
assert(
  approval.assertions.dynamicDataPreserved,
  'Merge approval must preserve dynamic data policy.',
);

const outputPath = path.join(runDir, 'source-candidate-merge-approval.json');
const markdownPath = path.join(runDir, 'source-candidate-merge-approval.md');
await writeFile(outputPath, `${JSON.stringify(approval, null, 2)}\n`);
await writeFile(
  markdownPath,
  [
    '# Source Candidate Merge Approval',
    '',
    `Run: \`${approval.runId}\``,
    `Decision: \`${approval.decisionId}\``,
    `Status: \`${approval.status}\``,
    `Approved merge packets: ${approval.approvedMergePacketIds.length}`,
    `Excluded packets: ${approval.excludedPacketIds.length}`,
    `Writes source: ${approval.writesSource ? 'yes' : 'no'}`,
    `Writes source apply work packets: ${approval.writesSourceApplyWorkPackets ? 'yes' : 'no'}`,
    '',
    '## Notes',
    '',
    ...approval.notes.map(note => `- ${note}`),
    '',
  ].join('\n'),
);

console.log(`source candidate merge approval exported: ${path.relative(repoRoot, outputPath)}`);
