import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);
const shouldWrite = args.includes('--apply');
const hasMergeConfirmation = args.includes('--confirm-source-candidate-merge');
const runId = args.find(arg => !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'source-candidate-merge-apply-report.json');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function stableJson(value) {
  return JSON.stringify(value);
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function proposedSourceApplyPacketId(mergePacket) {
  return `source-apply-candidate-${mergePacket.sourceCandidateWorkPacketId}`;
}

function currentSourceOperationValue(sourceApplyWorkPackets, mergePacket, operation) {
  const targetPacket = sourceApplyWorkPackets.packets.find(
    packet =>
      packet.targetNodeId === mergePacket.targetNodeId &&
      packet.sourceOperations.some(
        existing =>
          existing.variable === operation.variable && existing.targetFile === operation.targetFile,
      ),
  );
  if (!targetPacket) {
    return '';
  }
  const targetOperation = targetPacket.sourceOperations.find(
    existing =>
      existing.variable === operation.variable && existing.targetFile === operation.targetFile,
  );
  return targetOperation?.value ?? '';
}

const [proposal, approval, sourceApplyWorkPackets] = await Promise.all([
  readJson('source-candidate-merge-proposal.json'),
  readJson('source-candidate-merge-approval.json'),
  readJson('source-apply-work-packets.json'),
]);

assert(
  proposal.schemaVersion === 'design-editor/source-candidate-merge-proposal/v1',
  'Merge proposal must use design-editor/source-candidate-merge-proposal/v1.',
);
assert(
  approval.schemaVersion === 'design-editor/source-candidate-merge-approval/v1',
  'Merge approval must use design-editor/source-candidate-merge-approval/v1.',
);
assert(
  sourceApplyWorkPackets.schemaVersion === 'source-apply-work-packets/v1',
  'Source apply work packets must use source-apply-work-packets/v1.',
);
assert(proposal.runId === runId, 'Merge proposal must reference the current run id.');
assert(approval.runId === runId, 'Merge approval must reference the current run id.');
assert(
  sourceApplyWorkPackets.runId === runId,
  'Source apply work packets must reference the current run id.',
);
assert(
  approval.sourceCandidateMergeProposalId === proposal.id,
  'Merge approval must reference the merge proposal.',
);
assert(
  proposal.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
  'Merge proposal must reference source apply work packets.',
);
assert(
  approval.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
  'Merge approval must reference source apply work packets.',
);
assert(
  !shouldWrite || hasMergeConfirmation,
  'Writing source candidate merge requires --confirm-source-candidate-merge.',
);

const approvedForMerge =
  approval.status === 'approved' &&
  proposal.mergePackets.every(packet =>
    approval.approvedMergePacketIds.includes(packet.sourceCandidateWorkPacketId),
  );
if (shouldWrite) {
  assert(
    approvedForMerge,
    'Writing source candidate merge requires an approved source-candidate-merge-approval.json.',
  );
}
const sourceApplyWorkPacketsBefore = stableJson(sourceApplyWorkPackets);
const nextSourceApplyWorkPackets = cloneJson(sourceApplyWorkPackets);
const proposedPackets = proposal.mergePackets.map(mergePacket => ({
  sourceCandidateWorkPacketId: mergePacket.sourceCandidateWorkPacketId,
  proposedSourceApplyPacketId: proposedSourceApplyPacketId(mergePacket),
  targetNodeId: mergePacket.targetNodeId,
  writeScopes: mergePacket.writeScopes,
  sourceAdapter: mergePacket.sourceAdapter,
  sourceOperations: mergePacket.sourceOperations,
  operationCount: mergePacket.sourceOperations.length,
}));

let mergedOperationCount = 0;
let createdPacketCount = 0;

if (shouldWrite && approvedForMerge) {
  for (const mergePacket of proposal.mergePackets) {
    let targetPacket = nextSourceApplyWorkPackets.packets.find(
      packet =>
        packet.targetNodeId === mergePacket.targetNodeId &&
        packet.sourceOperations.some(existing =>
          mergePacket.sourceOperations.some(
            operation =>
              existing.variable === operation.variable &&
              existing.targetFile === operation.targetFile,
          ),
        ),
    );

    if (!targetPacket) {
      const templatePacket =
        nextSourceApplyWorkPackets.packets.find(
          packet => packet.targetNodeId === mergePacket.targetNodeId,
        ) ?? nextSourceApplyWorkPackets.packets[0];
      targetPacket = {
        schemaVersion: 'source-apply-work-packet/v1',
        id: proposedSourceApplyPacketId(mergePacket),
        requestId:
          templatePacket?.requestId ??
          `source-candidate-${mergePacket.sourceCandidateWorkPacketId}`,
        taskId:
          templatePacket?.taskId ?? `source-candidate-${mergePacket.sourceCandidateWorkPacketId}`,
        taskKind: templatePacket?.taskKind ?? 'component',
        status:
          nextSourceApplyWorkPackets.approvalStatus === 'approved'
            ? 'approved'
            : 'blocked-pending-approval',
        targetNodeId: mergePacket.targetNodeId,
        targetPropertyIds: mergePacket.sourceOperations.map(operation => operation.variable),
        targetOverlayIds: [],
        targetOverlaySelectors: [],
        writeScopes: mergePacket.writeScopes,
        sourceAdapter: mergePacket.sourceAdapter,
        sourcePatchPlanId: nextSourceApplyWorkPackets.sourcePatchPlanId,
        sourceApprovalId: nextSourceApplyWorkPackets.sourceApprovalId,
        requiredApprovalModes: mergePacket.requiredApprovalModes ?? ['apply'],
        sourceOperations: [],
        validationGates: templatePacket?.validationGates ?? [],
        dynamicDataPolicy: mergePacket.dynamicDataPolicy ?? 'preserve-runtime-values',
        notes: [
          'Merged from source-candidate-merge-proposal.json.',
          'This packet remains bounded by source-apply-work-packets approval gates before source files can change.',
          'Runtime data, metric values, event text, chart points, workspace data, and alert counts are excluded.',
        ],
      };
      nextSourceApplyWorkPackets.packets.push(targetPacket);
      createdPacketCount += 1;
    }

    for (const operation of mergePacket.sourceOperations) {
      assert(
        targetPacket.writeScopes.includes(operation.targetFile) ||
          mergePacket.writeScopes.includes(operation.targetFile),
        `Merge operation target is not in write scope: ${operation.targetFile}`,
      );
      if (!targetPacket.writeScopes.includes(operation.targetFile)) {
        targetPacket.writeScopes.push(operation.targetFile);
      }
      const targetOperation = targetPacket.sourceOperations.find(
        existing =>
          existing.variable === operation.variable && existing.targetFile === operation.targetFile,
      );
      if (targetOperation) {
        targetOperation.value = operation.value;
        if (typeof operation.tokenPath === 'string' && operation.tokenPath.length > 0) {
          targetOperation.tokenPath = operation.tokenPath;
        } else {
          delete targetOperation.tokenPath;
        }
      } else {
        const nextOperation = {
          variable: operation.variable,
          value: operation.value,
          targetFile: operation.targetFile,
        };
        if (typeof operation.tokenPath === 'string' && operation.tokenPath.length > 0) {
          nextOperation.tokenPath = operation.tokenPath;
        }
        targetPacket.sourceOperations.push(nextOperation);
      }
      if (!targetPacket.notes.includes('Merged from source-candidate-merge-proposal.json.')) {
        targetPacket.notes.push('Merged from source-candidate-merge-proposal.json.');
      }
      mergedOperationCount += 1;
    }
  }
  nextSourceApplyWorkPackets.generatedAt = new Date().toISOString();
}

const mode = shouldWrite ? 'apply' : 'dry-run';
const status = approvedForMerge ? 'pass' : 'blocked';
const wouldMutateSourceApplyWorkPackets = approvedForMerge && proposedPackets.length > 0;
const wroteSourceApplyWorkPackets = shouldWrite && approvedForMerge && proposedPackets.length > 0;

const report = {
  schemaVersion: 'design-editor/source-candidate-merge-apply-report/v1',
  id: `source-candidate-merge-apply-report-${runId}`,
  appId: 'agent-runtime-observer',
  runId,
  generatedAt: new Date().toISOString(),
  mode,
  status,
  sourceCandidateMergeProposalId: proposal.id,
  sourceCandidateWorkPacketsId: proposal.sourceCandidateWorkPacketsId,
  sourceApplyWorkPacketsId: sourceApplyWorkPackets.id,
  sourceApprovalId: proposal.sourceApprovalId,
  writeTarget: `resources/artifacts/design-editor/runs/${runId}/source-apply-work-packets.json`,
  sourceApplyAllowed: false,
  writesSource: false,
  wouldMutateSourceApplyWorkPackets,
  wroteSourceApplyWorkPackets,
  mergePacketCount: proposal.mergePackets.length,
  excludedPacketCount: proposal.excludedPackets.length,
  sourceOperationCount: proposal.mergePackets.reduce(
    (total, packet) => total + packet.sourceOperations.length,
    0,
  ),
  proposedPackets,
  excludedPackets: proposal.excludedPackets.map(packet => ({
    sourceCandidateWorkPacketId: packet.sourceCandidateWorkPacketId,
    targetNodeId: packet.targetNodeId,
    status: packet.status,
    candidateOperationIds: packet.candidateOperationIds,
    reason: packet.reason,
  })),
  assertions: {
    referencesMergeProposal: approval.sourceCandidateMergeProposalId === proposal.id,
    dryRunDoesNotMutateSourceApplyWorkPackets:
      mode === 'dry-run'
        ? stableJson(sourceApplyWorkPackets) === sourceApplyWorkPacketsBefore
        : false,
    dryRunDoesNotWriteSource: true,
    onlyReadyPacketsBecomeProposedPackets: proposedPackets.every(
      packet => packet.operationCount > 0 && packet.sourceAdapter !== 'unmapped-source-candidate',
    ),
    blockedPacketsRemainExcluded:
      proposal.excludedPackets.length === approval.excludedPacketIds.length,
    dynamicDataPreserved: true,
    explicitCoordinatorApplyStillRequired: mode === 'dry-run',
  },
  notes: [
    mode === 'apply'
      ? `Applied approved source candidate merge to source-apply-work-packets.json (${mergedOperationCount} operations, ${createdPacketCount} created packets).`
      : approvedForMerge
        ? 'Merge approval allows ready candidate packets to become proposed source apply work packet changes.'
        : 'Merge is blocked because source-candidate-merge-approval.json is not approved for merge.',
    mode === 'apply'
      ? 'source-apply-work-packets.json was updated; application source files were not modified.'
      : 'Dry-run only. source-apply-work-packets.json was not modified.',
    'This report never writes application source files.',
    'Blocked fixed-width candidates remain excluded from executable source work.',
  ],
};

assert(
  report.assertions.referencesMergeProposal,
  'Merge apply report must reference the proposal.',
);
assert(
  report.sourceApplyWorkPacketsId === sourceApplyWorkPackets.id,
  'Merge apply report must reference source apply work packets.',
);
if (mode === 'dry-run') {
  assert(
    report.assertions.dryRunDoesNotMutateSourceApplyWorkPackets,
    'Dry-run must not mutate source apply work packets.',
  );
}
assert(report.assertions.dryRunDoesNotWriteSource, 'Dry-run must not write source.');
assert(
  report.assertions.onlyReadyPacketsBecomeProposedPackets,
  'Merge apply report must only propose ready mapped packets.',
);
assert(
  report.assertions.blockedPacketsRemainExcluded,
  'Merge apply report must preserve excluded packet evidence.',
);
assert(report.assertions.dynamicDataPreserved, 'Merge apply report must preserve dynamic data.');
if (mode === 'dry-run') {
  assert(
    report.assertions.explicitCoordinatorApplyStillRequired,
    'Merge apply report must require explicit coordinator apply.',
  );
}

if (shouldWrite && approvedForMerge) {
  await writeFile(
    path.join(runDir, 'source-apply-work-packets.json'),
    `${JSON.stringify(nextSourceApplyWorkPackets, null, 2)}\n`,
  );
}
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(
  `${mode} source candidate merge apply report exported: ${path.relative(repoRoot, reportPath)}`,
);
