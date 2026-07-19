import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const operationPlanPath = path.join(evidenceRunDir, 'source-structure-operation-plan.json');
const reportPath = path.join(evidenceRunDir, 'source-structure-work-packets.json');
const selectedDetailFile =
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx';
const selectedDetailPath = path.join(repoRoot, selectedDetailFile);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function workPacketFromOperation(operationPlan, operation) {
  return {
    schemaVersion: 'design-editor/source-structure-work-packet/v1',
    id: `source-structure-work-${operation.id}`,
    operationPlanId: operationPlan.id,
    operationId: operation.id,
    candidateId: operation.candidateId,
    nodeId: operation.nodeId,
    targetFile: operation.targetFile,
    targetSelector: operation.targetSelector,
    operationType: operation.operationType,
    status: 'ready-for-exact-patch-authoring',
    requiredNextPacket: 'exact-source-patch-authoring',
    requiredApprovalModes: ['source-structure-apply', 'source-structure-revert'],
    sourceAnchors: operation.anchorSearch,
    implementationSteps: operation.implementationSteps,
    patchAuthoringRequirements: [
      'Capture the exact source snippet before editing.',
      'Write an explicit before/after patch proposal for coordinator review.',
      'Verify the patch touches only the selected structural target and preserves runtime data expressions.',
      'Generate a matching revert snippet before destructive source apply is allowed.',
    ],
    revertPlan: operation.revertPlan,
    dynamicDataPolicy: 'preserve-runtime-values',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    reason: `${operation.reason} This packet only opens exact patch authoring and remains blocked from source apply.`,
  };
}

await mkdir(evidenceRunDir, { recursive: true });

const [operationPlan, sourceBefore] = await Promise.all([
  readFile(operationPlanPath, 'utf8').then(JSON.parse),
  readFile(selectedDetailPath, 'utf8'),
]);

assert(
  operationPlan.schemaVersion === 'design-editor/source-structure-operation-plan/v1',
  'Operation plan must use design-editor/source-structure-operation-plan/v1.',
);
assert(operationPlan.runId === evidenceRunId, 'Operation plan must belong to the evidence run.');
assert(
  operationPlan.status === 'ready-for-coordinator-review',
  'Operation plan must be ready before work packets are authored.',
);
assert(operationPlan.sourceApplyAllowed === false, 'Operation plan must not allow source apply.');
assert(operationPlan.writesSource === false, 'Operation plan must not write source.');
assert(
  operationPlan.mutatesSourceApplyWork === false,
  'Operation plan must not mutate source apply work.',
);

const packets = operationPlan.operations.map(operation =>
  workPacketFromOperation(operationPlan, operation),
);

const report = {
  schemaVersion: 'design-editor/source-structure-work-packets/v1',
  id: `source-structure-work-packets-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt: new Date().toISOString(),
  sourceStructureOperationPlanId: operationPlan.id,
  sourceApplyAllowed: false,
  writesSource: false,
  mutatesSourceApplyWork: false,
  packets,
  summary: {
    packetCount: packets.length,
    readyForPatchAuthoringCount: packets.filter(
      packet => packet.status === 'ready-for-exact-patch-authoring',
    ).length,
    blockedPacketCount: 0,
    sourceWriteCount: 0,
  },
  assertions: {
    referencesOperationPlan:
      operationPlan.schemaVersion === 'design-editor/source-structure-operation-plan/v1',
    operationPlanReadyForReview: operationPlan.status === 'ready-for-coordinator-review',
    allPacketsPreserveDynamicData: packets.every(
      packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
    ),
    allPacketsRequirePatchAuthoring: packets.every(
      packet => packet.requiredNextPacket === 'exact-source-patch-authoring',
    ),
    allPacketsHaveRevertRequirement: packets.every(packet => packet.revertPlan.required === true),
    noSourceWrites: packets.every(packet => packet.writesSource === false),
    noSourceApplyWorkMutation: packets.every(packet => packet.mutatesSourceApplyWork === false),
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports source-structure work packets as exact patch authoring inputs only.',
    'The packets intentionally do not contain patch text and cannot be consumed by CSS-variable source apply work.',
    'A later coordinator-approved source-structure apply path must record exact before/after source patches and revert snippets.',
  ],
};

assert(
  report.packets.length === 1,
  'Expected one source-structure work packet for the evidence run.',
);
assert(
  report.summary.readyForPatchAuthoringCount === report.packets.length,
  'All packets should be ready for exact patch authoring.',
);
assert(
  report.packets.every(packet => packet.sourceApplyAllowed === false),
  'Source structure work packets must not allow source apply.',
);
assert(
  report.packets.every(packet => packet.writesSource === false),
  'Source structure work packets must not write source.',
);
assert(
  report.packets.every(packet => packet.mutatesSourceApplyWork === false),
  'Source structure work packets must not mutate source apply work.',
);
assert(
  report.packets.every(packet => packet.patchAuthoringRequirements.length >= 4),
  'Every packet needs explicit patch authoring requirements.',
);
assert(
  report.packets.every(packet =>
    packet.sourceAnchors.some(
      anchor =>
        anchor.attribute === 'data-slot' &&
        anchor.value === 'proposed-action' &&
        anchor.foundInSource,
    ),
  ),
  'Every packet should retain the proposed-action source anchor evidence.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure work packet smoke.',
);

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`source structure work packets exported: ${path.relative(repoRoot, reportPath)}`);
