import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyRegisteredSourceOperation } from './registered-source-operation-adapters.mjs';
import { assertRegisteredSourceApplyProvenance } from './source-candidate-merge-integrity.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);
const shouldWrite = args.includes('--apply');
const shouldRevert = args.includes('--revert');
const hasApplyConfirmation = args.includes('--confirm-source-apply-work');
const hasRevertConfirmation = args.includes('--confirm-source-revert-work');
const runId = args.find(arg => !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const packetsPath = path.join(runDir, 'source-apply-work-packets.json');
const approvalPath = path.join(runDir, 'source-apply-approval.json');
const previousApplyReportPath = path.join(runDir, 'source-apply-work-report.json');
const reportPath = path.join(
  runDir,
  shouldRevert ? 'source-apply-work-revert-report.json' : 'source-apply-work-report.json',
);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJsonFromRun(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

const packets = JSON.parse(await readFile(packetsPath, 'utf8'));
const approval = JSON.parse(await readFile(approvalPath, 'utf8'));

assert(
  !(shouldRevert && hasApplyConfirmation),
  'Use --confirm-source-revert-work with --revert, not --confirm-source-apply-work.',
);
assert(
  !(!shouldRevert && hasRevertConfirmation),
  'Use --confirm-source-apply-work for source apply work, not --confirm-source-revert-work.',
);
assert(
  !shouldWrite || shouldRevert || hasApplyConfirmation,
  'Writing source apply work requires --confirm-source-apply-work.',
);
assert(
  !shouldWrite || !shouldRevert || hasRevertConfirmation,
  'Writing source revert work requires --confirm-source-revert-work.',
);
assert(
  packets.schemaVersion === 'source-apply-work-packets/v1',
  'Source apply work packets must use source-apply-work-packets/v1.',
);
assert(
  approval.schemaVersion === 'source-apply-approval/v1',
  'Writing source work requires a source-apply-approval/v1 packet.',
);
assert(
  approval.id === packets.sourceApprovalId,
  'Source apply work packets must reference the same approval packet.',
);
assert(
  approval.sourcePatchPlanId === packets.sourcePatchPlanId,
  'Source apply work packets must reference the same source patch plan as approval.',
);
assert(approval.runId === runId, 'Source apply approval must reference the current run id.');

const hasRegisteredSourceOperations = packets.packets.some(packet =>
  packet.sourceOperations.some(
    operation => operation.kind === 'set-registered-component-recipe-default',
  ),
);
if (hasRegisteredSourceOperations) {
  const [workPackets, proposal, mergeApproval] = await Promise.all([
    readJsonFromRun('source-candidate-work-packets.json'),
    readJsonFromRun('source-candidate-merge-proposal.json'),
    readJsonFromRun('source-candidate-merge-approval.json'),
  ]);
  assertRegisteredSourceApplyProvenance({
    sourceApplyWorkPackets: packets,
    workPackets,
    proposal,
    approval: mergeApproval,
  });
}

const writeMode = shouldRevert ? 'revert' : 'apply';
const destructiveWriteAllowed =
  approval.status === 'approved' && approval.approvedModes.includes(writeMode);
if (shouldWrite) {
  assert(
    destructiveWriteAllowed,
    `Writing source ${writeMode} work requires approval.status approved and approvedModes including ${writeMode}.`,
  );
}

const previousApplyReport = shouldRevert
  ? JSON.parse(await readFile(previousApplyReportPath, 'utf8'))
  : null;
if (previousApplyReport) {
  assert(
    previousApplyReport.schemaVersion === 'source-apply-work-report/v1',
    'Source work revert requires a source-apply-work-report/v1 packet.',
  );
  assert(
    previousApplyReport.sourceApplyWorkPacketsId === packets.id,
    'Source work revert report must reference the same work packet bundle.',
  );
}

const allOperations = packets.packets.flatMap(packet =>
  packet.sourceOperations.map(operation => ({ ...operation, packetId: packet.id })),
);
const targetFiles = [...new Set(allOperations.map(operation => operation.targetFile))];
const operationsByFile = new Map();

for (const packet of packets.packets) {
  assert(
    packet.sourcePatchPlanId === packets.sourcePatchPlanId,
    `Packet must reference the bundle source patch plan: ${packet.id}`,
  );
  assert(
    packet.sourceApprovalId === packets.sourceApprovalId,
    `Packet must reference the bundle approval: ${packet.id}`,
  );
  assert(
    packet.dynamicDataPolicy === 'preserve-runtime-values',
    `Packet must preserve runtime values: ${packet.id}`,
  );
  for (const operation of packet.sourceOperations) {
    assert(
      packet.writeScopes.includes(operation.targetFile),
      `Packet operation target is not in writeScopes: ${packet.id} ${operation.targetFile}`,
    );
    if (!operationsByFile.has(operation.targetFile)) {
      operationsByFile.set(operation.targetFile, []);
    }
    operationsByFile.get(operation.targetFile).push({ ...operation, packetId: packet.id });
  }
}

const fileContents = new Map();
for (const targetFile of targetFiles) {
  const absoluteTarget = path.join(repoRoot, targetFile);
  assert(await fileExists(absoluteTarget), `Source target file does not exist: ${targetFile}`);
  fileContents.set(targetFile, await readFile(absoluteTarget, 'utf8'));
}

const operationsByPacket = new Map();
const mode = shouldRevert
  ? shouldWrite
    ? 'revert'
    : 'revert-dry-run'
  : shouldWrite
    ? 'apply'
    : 'dry-run';

for (const [targetFile, operations] of operationsByFile.entries()) {
  let content = fileContents.get(targetFile);

  for (const operation of operations) {
    if (operation.kind === 'set-registered-component-recipe-default') {
      const { packetId, ...registeredOperation } = operation;
      const previousOperationReport = previousApplyReport?.packets
        .flatMap(packet => packet.operations)
        .find(
          previousOperation =>
            previousOperation.operationKind === operation.kind &&
            previousOperation.adapterId === operation.adapterId &&
            previousOperation.targetFile === targetFile,
        );
      if (shouldRevert) {
        assert(
          previousOperationReport,
          `Source work revert requires previous registered operation report: ${targetFile} ${operation.adapterId}`,
        );
      }
      const projected = applyRegisteredSourceOperation({
        content,
        operation: registeredOperation,
        direction: shouldRevert ? 'revert' : 'apply',
        previousCurrentValue: previousOperationReport?.currentValue,
      });
      if (!operationsByPacket.has(packetId)) {
        operationsByPacket.set(packetId, []);
      }
      operationsByPacket.get(packetId).push(projected.report);
      if (shouldWrite && projected.report.changed) content = projected.content;
      continue;
    }

    const declarationPattern = new RegExp(
      `(^\\s*${escapeRegExp(operation.variable)}\\s*:\\s*)([^;]+)(;)`,
      'm',
    );
    const match = content.match(declarationPattern);
    assert(match, `CSS variable declaration was not found in ${targetFile}: ${operation.variable}`);

    const previousOperationReport = previousApplyReport?.packets
      .flatMap(packet => packet.operations)
      .find(
        previousOperation =>
          previousOperation.variable === operation.variable &&
          previousOperation.targetFile === targetFile,
      );
    if (shouldRevert) {
      assert(
        previousOperationReport,
        `Source work revert requires previous apply report operation: ${targetFile} ${operation.variable}`,
      );
    }

    const currentValue = match[2].trim();
    const plannedValue = shouldRevert ? previousOperationReport.currentValue : operation.value;
    const changed = currentValue !== plannedValue;
    const operationReport = {
      variable: operation.variable,
      targetFile,
      currentValue,
      plannedValue,
      direction: shouldRevert ? 'revert' : 'apply',
      changed,
    };
    if (typeof operation.tokenPath === 'string' && operation.tokenPath.length > 0) {
      operationReport.tokenPath = operation.tokenPath;
    }

    if (!operationsByPacket.has(operation.packetId)) {
      operationsByPacket.set(operation.packetId, []);
    }
    operationsByPacket.get(operation.packetId).push(operationReport);

    if (shouldWrite && changed) {
      content = content.replace(declarationPattern, `$1${plannedValue}$3`);
    }
  }

  if (shouldWrite && content !== fileContents.get(targetFile)) {
    await writeFile(path.join(repoRoot, targetFile), content);
  }
}

const packetReports = packets.packets.map(packet => {
  const operations = operationsByPacket.get(packet.id) || [];
  return {
    packetId: packet.id,
    requestId: packet.requestId,
    taskId: packet.taskId,
    targetNodeId: packet.targetNodeId,
    targetPropertyIds: packet.targetPropertyIds,
    targetOverlayIds: packet.targetOverlayIds,
    status:
      destructiveWriteAllowed || approval.status === 'approved'
        ? 'ready'
        : 'blocked-pending-approval',
    operationCount: operations.length,
    changedOperations: operations.filter(operation => operation.changed).length,
    operations,
  };
});

const blockedPacketCount = packetReports.filter(
  packet => packet.status === 'blocked-pending-approval',
).length;
const changedOperations = packetReports.reduce(
  (total, packet) => total + packet.changedOperations,
  0,
);
const report = {
  schemaVersion: 'source-apply-work-report/v1',
  id: shouldRevert
    ? 'source-apply-work-revert-report-initial-preview-scaffold'
    : 'source-apply-work-report-initial-preview-scaffold',
  runId,
  mode,
  status: blockedPacketCount > 0 ? 'blocked-pending-approval' : 'pass',
  generatedAt: new Date().toISOString(),
  sourceApplyWorkPacketsId: packets.id,
  sourcePatchPlanId: packets.sourcePatchPlanId,
  sourceApprovalId: packets.sourceApprovalId,
  approvalStatus: approval.status,
  destructiveWriteRequested: shouldWrite,
  destructiveWriteAllowed,
  packetCount: packetReports.length,
  blockedPacketCount,
  readyPacketCount: packetReports.length - blockedPacketCount,
  operationCount: allOperations.length,
  changedOperations,
  targetFiles,
  packets: packetReports,
  assertions: {
    allPacketsReferenceWorkPacketBundle: packetReports.length === packets.packets.length,
    allPacketsReferenceSourcePatchPlan: packets.packets.every(
      packet => packet.sourcePatchPlanId === packets.sourcePatchPlanId,
    ),
    allPacketsReferenceApproval: packets.packets.every(
      packet => packet.sourceApprovalId === packets.sourceApprovalId,
    ),
    allPacketOperationsResolveCssVariables: packetReports.every(
      packet =>
        packet.operationCount ===
        packets.packets.find(sourcePacket => sourcePacket.id === packet.packetId).sourceOperations
          .length,
    ),
    allPacketOperationsResolveRegisteredAdapters: packetReports.every(
      packet =>
        packet.operationCount ===
        packets.packets.find(sourcePacket => sourcePacket.id === packet.packetId).sourceOperations
          .length,
    ),
    selectedTargetGroupPacketCovered:
      packets.assertions.selectedTargetGroupPacketFound &&
      packetReports.some(packet => packet.targetOverlayIds.length > 0),
    dynamicDataPreserved: packets.assertions.allPacketsPreserveDynamicData,
    noSourceWriteWithoutApproval: !shouldWrite || destructiveWriteAllowed,
  },
  notes: [
    mode === 'apply'
      ? 'Applied reviewed source apply work packets to bounded write scopes.'
      : mode === 'revert'
        ? 'Reverted reviewed source apply work packets to values captured in source-apply-work-report.json.'
        : `${mode} only. No source files were modified.`,
    'Runtime data, metric values, event text, chart points, workspace data, and alert counts remain excluded from packet execution.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(
  `${report.mode} source apply work report exported: ${path.relative(repoRoot, reportPath)}`,
);
