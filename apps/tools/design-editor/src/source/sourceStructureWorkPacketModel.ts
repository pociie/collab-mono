import type {
  SourceStructureOperationPlan,
  SourceStructurePlannedOperation,
} from './sourceStructureOperationPlanModel';

export type SourceStructureWorkPacketStatus =
  | 'ready-for-exact-patch-authoring'
  | 'blocked-by-operation-plan';

export type SourceStructureWorkPacket = {
  schemaVersion: 'design-editor/source-structure-work-packet/v1';
  id: string;
  operationPlanId: string;
  operationId: string;
  candidateId: string;
  nodeId: string;
  targetFile: string;
  targetSelector: string;
  operationType: SourceStructurePlannedOperation['operationType'];
  status: SourceStructureWorkPacketStatus;
  requiredNextPacket: 'exact-source-patch-authoring';
  requiredApprovalModes: Array<'source-structure-apply' | 'source-structure-revert'>;
  sourceAnchors: SourceStructurePlannedOperation['anchorSearch'];
  implementationSteps: string[];
  patchAuthoringRequirements: string[];
  revertPlan: SourceStructurePlannedOperation['revertPlan'];
  dynamicDataPolicy: 'preserve-runtime-values';
  sourceApplyAllowed: false;
  writesSource: false;
  mutatesSourceApplyWork: false;
  reason: string;
};

export type SourceStructureWorkPackets = {
  schemaVersion: 'design-editor/source-structure-work-packets/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceStructureOperationPlanId: string;
  sourceApplyAllowed: false;
  writesSource: false;
  mutatesSourceApplyWork: false;
  packets: SourceStructureWorkPacket[];
  summary: {
    packetCount: number;
    readyForPatchAuthoringCount: number;
    blockedPacketCount: number;
    sourceWriteCount: 0;
  };
  assertions: {
    referencesOperationPlan: boolean;
    operationPlanReadyForReview: boolean;
    allPacketsPreserveDynamicData: boolean;
    allPacketsRequirePatchAuthoring: boolean;
    allPacketsHaveRevertRequirement: boolean;
    noSourceWrites: boolean;
    noSourceApplyWorkMutation: boolean;
  };
  notes: string[];
};

export function sourceStructureWorkPacketsFromOperationPlan(
  operationPlan: SourceStructureOperationPlan,
  options: { generatedAt: string; id?: string },
): SourceStructureWorkPackets {
  const planReady =
    operationPlan.status === 'ready-for-coordinator-review' &&
    operationPlan.assertions.approvedMappingDecisionPresent &&
    operationPlan.assertions.allOperationsHaveRevertPlan;
  const packets = planReady
    ? operationPlan.operations.map(operation => workPacketFromOperation(operationPlan, operation))
    : [];

  return {
    schemaVersion: 'design-editor/source-structure-work-packets/v1',
    id: options.id ?? `source-structure-work-packets-${operationPlan.runId}`,
    runId: operationPlan.runId,
    generatedAt: options.generatedAt,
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
      blockedPacketCount: planReady
        ? 0
        : Math.max(operationPlan.summary.blockedOperationCount, operationPlan.operations.length),
      sourceWriteCount: 0,
    },
    assertions: {
      referencesOperationPlan:
        operationPlan.schemaVersion === 'design-editor/source-structure-operation-plan/v1',
      operationPlanReadyForReview: planReady,
      allPacketsPreserveDynamicData: packets.every(
        packet => packet.dynamicDataPolicy === 'preserve-runtime-values',
      ),
      allPacketsRequirePatchAuthoring: packets.every(
        packet => packet.requiredNextPacket === 'exact-source-patch-authoring',
      ),
      allPacketsHaveRevertRequirement: packets.every(packet => packet.revertPlan.required),
      noSourceWrites: packets.every(packet => packet.writesSource === false),
      noSourceApplyWorkMutation: packets.every(packet => packet.mutatesSourceApplyWork === false),
    },
    notes: [
      'Source structure work packets are review and patch-authoring inputs, not executable source apply work.',
      'Each packet requires exact source patch text and captured revert snippets before any destructive apply path can be opened.',
      'Runtime data expressions, metrics, workspace state, trace events, and recommendation values must remain preserved.',
    ],
  };
}

function workPacketFromOperation(
  operationPlan: SourceStructureOperationPlan,
  operation: SourceStructurePlannedOperation,
): SourceStructureWorkPacket {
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
