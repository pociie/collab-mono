import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const sourceRunId = '2026-07-09-module-priority-preview-scaffold';
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const runId = `tools-design-editor-token-merge-smoke-${Date.now().toString(36)}`;
const runsRoot = path.join(repoRoot, 'resources/artifacts/design-editor/runs');
const sourceRunDir = path.join(runsRoot, sourceRunId);
const runDir = path.join(runsRoot, runId);
const evidenceRunDir = path.join(runsRoot, evidenceRunId);
const reportPath = path.join(evidenceRunDir, 'source-candidate-token-merge-smoke.json');
const stylesPath = path.join(repoRoot, 'apps/tools/agent-runtime-observer/src/styles.css');
const stylesFile = 'apps/tools/agent-runtime-observer/src/styles.css';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function writeJson(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

await rm(runDir, { recursive: true, force: true });
await mkdir(runDir, { recursive: true });
await mkdir(evidenceRunDir, { recursive: true });
await cp(sourceRunDir, runDir, { recursive: true });

const stylesBefore = await readFile(stylesPath, 'utf8');

try {
  const sourceApplyWorkPacketsPath = path.join(runDir, 'source-apply-work-packets.json');
  const sourceApplyApprovalPath = path.join(runDir, 'source-apply-approval.json');
  const sourceApplyWorkPackets = await readJson(sourceApplyWorkPacketsPath);
  const sourceApplyApproval = await readJson(sourceApplyApprovalPath);
  sourceApplyWorkPackets.runId = runId;
  sourceApplyWorkPackets.generatedAt = new Date().toISOString();
  sourceApplyWorkPackets.packets = [];
  sourceApplyWorkPackets.assertions = {
    ...sourceApplyWorkPackets.assertions,
    selectedTargetGroupPacketFound: false,
  };
  sourceApplyApproval.runId = runId;
  sourceApplyApproval.generatedAt = new Date().toISOString();
  await writeJson(sourceApplyWorkPacketsPath, sourceApplyWorkPackets);
  await writeJson(sourceApplyApprovalPath, sourceApplyApproval);

  const sourceCandidateWorkPacketsId = `source-candidate-work-packets-${runId}`;
  const mergePacketId = 'source-candidate-work-runtime-risk-overview-mapped-token-reference';
  const excludedPacketId = 'source-candidate-work-selected-module-detail-blocked-structural-review';
  const proposal = {
    schemaVersion: 'design-editor/source-candidate-merge-proposal/v1',
    id: `source-candidate-merge-proposal-${runId}`,
    appId: 'agent-runtime-observer',
    runId,
    generatedAt: new Date().toISOString(),
    sourceCandidateWorkPacketsId,
    sourceApplyWorkPacketsId: sourceApplyWorkPackets.id,
    sourceApprovalId: sourceApplyWorkPackets.sourceApprovalId,
    proposalStatus: 'draft',
    sourceApplyAllowed: false,
    writesSource: false,
    mergePackets: [
      {
        sourceCandidateWorkPacketId: mergePacketId,
        targetNodeId: 'runtime-risk-overview',
        sourceAdapter: 'token-reference',
        writeScopes: [stylesFile],
        sourceOperations: [
          {
            variable: '--runtime-overview-surface',
            value: '#fafbfd',
            targetFile: stylesFile,
            tokenPath: 'surface.panel',
          },
        ],
        requiredApprovalModes: ['apply'],
        dynamicDataPolicy: 'preserve-runtime-values',
      },
    ],
    excludedPackets: [
      {
        sourceCandidateWorkPacketId: excludedPacketId,
        targetNodeId: 'selected-module-detail',
        status: 'blocked-source-mapping',
        candidateOperationIds: ['candidate-selected-detail-remove-action'],
        reason:
          'Structural review candidate remains excluded until coordinator-approved source mapping exists.',
      },
    ],
    summary: {
      readyPacketCount: 1,
      excludedPacketCount: 1,
      sourceOperationCount: 1,
      targetWriteScopeCount: 1,
    },
    assertions: {
      proposalDoesNotWriteSource: true,
      proposalDoesNotMutateSourceApplyWorkPackets: true,
      onlyReadyPacketsProposed: true,
      blockedPacketsExcluded: true,
      allProposedPacketsPreserveDynamicData: true,
      sourceApplyRemainsApprovalGated: true,
    },
    notes: [
      'Synthetic token-reference proposal for writer smoke validation.',
      'Application source files must remain untouched.',
    ],
  };
  await writeJson(path.join(runDir, 'source-candidate-merge-proposal.json'), proposal);

  const approval = {
    schemaVersion: 'design-editor/source-candidate-merge-approval/v1',
    id: `source-candidate-merge-approval-${runId}`,
    runId,
    generatedAt: new Date().toISOString(),
    sourceCandidateMergeProposalId: proposal.id,
    sourceCandidateWorkPacketsId,
    sourceApplyWorkPacketsId: sourceApplyWorkPackets.id,
    sourceApprovalId: sourceApplyWorkPackets.sourceApprovalId,
    decisionId: 'approve-merge',
    status: 'approved',
    approvedMergePacketIds: [mergePacketId],
    excludedPacketIds: [excludedPacketId],
    reviewer: 'coordinator',
    requiresExplicitApply: true,
    writesSource: false,
    writesSourceApplyWorkPackets: false,
    assertions: {
      referencesMergeProposal: true,
      referencesSourceApplyWorkPackets: true,
      approvalDoesNotWriteSource: true,
      approvalDoesNotMutateSourceApplyWorkPackets: true,
      blockedPacketsExcluded: true,
      onlyReadyPacketsApproved: true,
      explicitApplyRequired: true,
      dynamicDataPreserved: true,
    },
    notes: ['Synthetic approval for token merge writer smoke.'],
  };
  await writeJson(path.join(runDir, 'source-candidate-merge-approval.json'), approval);

  await execFileAsync(
    'node',
    [
      'apps/tools/agent-runtime-observer/scripts/apply-source-candidate-merge.mjs',
      runId,
      '--apply',
      '--confirm-source-candidate-merge',
    ],
    { cwd: repoRoot },
  );

  await execFileAsync(
    'node',
    ['apps/tools/agent-runtime-observer/scripts/apply-source-apply-work-packets.mjs', runId],
    { cwd: repoRoot },
  );

  await execFileAsync(
    'node',
    [
      'apps/tools/agent-runtime-observer/scripts/apply-source-apply-work-packets.mjs',
      runId,
      '--revert',
    ],
    { cwd: repoRoot },
  );

  const afterPackets = await readJson(sourceApplyWorkPacketsPath);
  const mergeReport = await readJson(path.join(runDir, 'source-candidate-merge-apply-report.json'));
  const sourceApplyWorkReport = await readJson(path.join(runDir, 'source-apply-work-report.json'));
  const sourceApplyWorkRevertReport = await readJson(
    path.join(runDir, 'source-apply-work-revert-report.json'),
  );
  const tokenPacket = afterPackets.packets.find(
    packet =>
      packet.sourceAdapter === 'token-reference' &&
      packet.sourceOperations.some(operation => operation.tokenPath === 'surface.panel'),
  );
  const tokenOperation = tokenPacket?.sourceOperations.find(
    operation => operation.tokenPath === 'surface.panel',
  );
  const tokenDryRunOperation = sourceApplyWorkReport.packets
    .flatMap(packet => packet.operations)
    .find(operation => operation.tokenPath === 'surface.panel');
  const tokenRevertDryRunOperation = sourceApplyWorkRevertReport.packets
    .flatMap(packet => packet.operations)
    .find(operation => operation.tokenPath === 'surface.panel');
  const stylesAfter = await readFile(stylesPath, 'utf8');

  assert(tokenPacket, 'Token-reference source apply work packet was not created.');
  assert(
    tokenOperation?.variable === '--runtime-overview-surface',
    'Token operation variable was not preserved.',
  );
  assert(tokenOperation.value === '#fafbfd', 'Token operation value was not preserved.');
  assert(
    tokenOperation.targetFile === stylesFile,
    'Token operation target file was not preserved.',
  );
  assert(
    mergeReport.writesSource === false,
    'Merge report must not write application source files.',
  );
  assert(
    mergeReport.wroteSourceApplyWorkPackets === true,
    'Merge report should write source-apply-work-packets in confirmed smoke mode.',
  );
  assert(
    mergeReport.proposedPackets.some(
      packet =>
        packet.sourceAdapter === 'token-reference' &&
        packet.sourceOperations.some(operation => operation.tokenPath === 'surface.panel'),
    ),
    'Merge apply report did not preserve tokenPath in proposed packets.',
  );
  assert(
    tokenDryRunOperation?.variable === '--runtime-overview-surface',
    'Source apply work dry-run report did not preserve tokenPath.',
  );
  assert(
    sourceApplyWorkReport.mode === 'dry-run',
    'Source apply work smoke must run in dry-run mode.',
  );
  assert(
    sourceApplyWorkReport.destructiveWriteRequested === false,
    'Source apply work dry-run must not request destructive writes.',
  );
  assert(
    tokenRevertDryRunOperation?.variable === '--runtime-overview-surface',
    'Source apply work revert dry-run report did not preserve tokenPath.',
  );
  assert(
    sourceApplyWorkRevertReport.mode === 'revert-dry-run',
    'Source apply work smoke must run revert in dry-run mode.',
  );
  assert(
    sourceApplyWorkRevertReport.destructiveWriteRequested === false,
    'Source apply work revert dry-run must not request destructive writes.',
  );
  assert(stylesBefore === stylesAfter, 'Application styles.css changed during token merge smoke.');

  const report = {
    schemaVersion: 'design-editor/source-candidate-token-merge-smoke/v1',
    id: `source-candidate-token-merge-smoke-${runId}`,
    sourceRunId,
    runId,
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      tokenPacketId: tokenPacket.id,
      tokenVariable: tokenOperation.variable,
      tokenPath: tokenOperation.tokenPath,
      tokenValue: tokenOperation.value,
      sourceAdapter: tokenPacket.sourceAdapter,
      wroteSourceApplyWorkPackets: mergeReport.wroteSourceApplyWorkPackets,
      writesSource: mergeReport.writesSource,
      sourceApplyWorkReportMode: sourceApplyWorkReport.mode,
      tokenPathPreservedInSourceApplyWorkReport:
        tokenDryRunOperation?.tokenPath === 'surface.panel',
      sourceApplyWorkRevertReportMode: sourceApplyWorkRevertReport.mode,
      tokenPathPreservedInSourceApplyWorkRevertReport:
        tokenRevertDryRunOperation?.tokenPath === 'surface.panel',
      applicationSourceUnchanged: stylesBefore === stylesAfter,
      excludedPacketCount: mergeReport.excludedPacketCount,
    },
    notes: [
      'The smoke uses a temporary copied run and removes it after validation.',
      'It confirms tokenPath survives coordinator-approved source-candidate merge into source-apply-work-packets.json.',
      'It confirms source-apply-work dry-run reports preserve tokenPath without destructive source writes.',
      'It confirms source-apply-work revert dry-run reports preserve tokenPath without destructive source writes.',
      'It confirms application source files are not modified by source-candidate merge apply.',
    ],
  };
  await writeJson(reportPath, report);
  console.log(
    `source candidate token merge smoke exported: ${path.relative(repoRoot, reportPath)}`,
  );
} finally {
  await rm(runDir, { recursive: true, force: true });
}
