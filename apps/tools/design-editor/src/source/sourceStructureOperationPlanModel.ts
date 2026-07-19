import type { SourceStructureDecisionPacket } from './sourceStructureDecisionPacketModel';
import type {
  SourceStructurePacket,
  SourceStructurePacketRecord,
} from './sourceStructurePacketModel';

export type SourceStructurePlannedOperation = {
  id: string;
  candidateId: string;
  nodeId: string;
  targetFile: string;
  targetSelector: string;
  operationType: 'remove-jsx-subtree-by-anchor' | 'manual-structure-edit';
  status: 'draft';
  sourceAnchorStatus: SourceStructurePacketRecord['sourceAnchorStatus'];
  anchorConfidence: SourceStructurePacketRecord['anchorConfidence'];
  anchorSearch: Array<{
    attribute: string;
    value: string;
    foundInSource: boolean;
  }>;
  implementationSteps: string[];
  revertPlan: {
    required: true;
    strategy: 'restore-recorded-source-snippet-before-apply';
    notes: string[];
  };
  dynamicDataPolicy: 'preserve-runtime-values';
  sourceApplyAllowed: false;
  writesSource: false;
  mutatesSourceApplyWork: false;
  reason: string;
};

export type SourceStructureOperationPlan = {
  schemaVersion: 'design-editor/source-structure-operation-plan/v1';
  id: string;
  runId: string;
  generatedAt: string;
  status: 'ready-for-coordinator-review' | 'blocked-by-decision';
  sourceStructureDecisionPacketId: string;
  sourceStructurePacketId: string;
  sourceApplyAllowed: false;
  writesSource: false;
  mutatesSourceApplyWork: false;
  operations: SourceStructurePlannedOperation[];
  summary: {
    operationCount: number;
    reversibleOperationCount: number;
    blockedOperationCount: number;
    sourceWriteCount: 0;
  };
  assertions: {
    referencesDecisionPacket: boolean;
    referencesSourceStructurePacket: boolean;
    approvedMappingDecisionPresent: boolean;
    noSourceWrites: boolean;
    noSourceApplyWorkMutation: boolean;
    allOperationsHaveRevertPlan: boolean;
    dynamicDataPreserved: boolean;
  };
  notes: string[];
};

export function sourceStructureOperationPlanFromDecision(
  decisionPacket: SourceStructureDecisionPacket,
  sourceStructurePacket: SourceStructurePacket,
  sourceFiles: Record<string, string>,
  options: { generatedAt: string; id?: string },
): SourceStructureOperationPlan {
  const approvedMapping = decisionPacket.availableDecisions.find(
    decision => decision.id === 'approve-source-structure-mapping' && decision.allowed,
  );
  const canPlanOperations =
    Boolean(approvedMapping) &&
    decisionPacket.assertions.sourceStructureEvidencePassed &&
    decisionPacket.assertions.approvedDecisionDoesNotCreateSourceOperations;
  const operations = canPlanOperations
    ? sourceStructurePacket.records.map(record => operationFromRecord(record, sourceFiles))
    : [];

  return {
    schemaVersion: 'design-editor/source-structure-operation-plan/v1',
    id: options.id ?? `source-structure-operation-plan-${sourceStructurePacket.runId}`,
    runId: sourceStructurePacket.runId,
    generatedAt: options.generatedAt,
    status: canPlanOperations ? 'ready-for-coordinator-review' : 'blocked-by-decision',
    sourceStructureDecisionPacketId: decisionPacket.id,
    sourceStructurePacketId: sourceStructurePacket.id,
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    operations,
    summary: {
      operationCount: operations.length,
      reversibleOperationCount: operations.filter(operation => operation.revertPlan.required)
        .length,
      blockedOperationCount: canPlanOperations ? 0 : sourceStructurePacket.records.length,
      sourceWriteCount: 0,
    },
    assertions: {
      referencesDecisionPacket: decisionPacket.sourceStructurePacketId === sourceStructurePacket.id,
      referencesSourceStructurePacket:
        sourceStructurePacket.schemaVersion === 'design-editor/source-structure-packet/v1',
      approvedMappingDecisionPresent: Boolean(approvedMapping),
      noSourceWrites: operations.every(operation => operation.writesSource === false),
      noSourceApplyWorkMutation: operations.every(
        operation => operation.mutatesSourceApplyWork === false,
      ),
      allOperationsHaveRevertPlan: operations.every(operation => operation.revertPlan.required),
      dynamicDataPreserved: operations.every(
        operation => operation.dynamicDataPolicy === 'preserve-runtime-values',
      ),
    },
    notes: [
      'Source structure operation plans are coordinator-review artifacts and do not write source.',
      'The plan records concrete source-edit intent and a required revert strategy before any source apply packet can exist.',
      'A later approval-gated source apply path must record exact snippets or patches before applying this operation.',
    ],
  };
}

function operationFromRecord(
  record: SourceStructurePacketRecord,
  sourceFiles: Record<string, string>,
): SourceStructurePlannedOperation {
  const operationType =
    record.requestedChange === 'remove' ? 'remove-jsx-subtree-by-anchor' : 'manual-structure-edit';
  const sourceText = sourceFiles[record.targetFile] ?? '';
  const anchorSearch = selectorAnchorsFromSelector(record.targetSelector).map(anchor => ({
    ...anchor,
    foundInSource: sourceTextIncludesAnchor(sourceText, anchor),
  }));

  return {
    id: `operation-${record.candidateId}`,
    candidateId: record.candidateId,
    nodeId: record.nodeId,
    targetFile: record.targetFile,
    targetSelector: record.targetSelector,
    operationType,
    status: 'draft',
    sourceAnchorStatus: record.sourceAnchorStatus,
    anchorConfidence: record.anchorConfidence,
    anchorSearch,
    implementationSteps: implementationStepsForRecord(record, operationType),
    revertPlan: {
      required: true,
      strategy: 'restore-recorded-source-snippet-before-apply',
      notes: [
        'Before any apply command, capture the original source snippet containing the selected anchors.',
        'Revert must restore that snippet and rerun observer typecheck plus design-editor validation smoke.',
      ],
    },
    dynamicDataPolicy: 'preserve-runtime-values',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    reason: `${record.reason} Operation planning is draft-only until a source approval gate accepts exact patch text.`,
  };
}

function implementationStepsForRecord(
  record: SourceStructurePacketRecord,
  operationType: SourceStructurePlannedOperation['operationType'],
) {
  if (operationType === 'remove-jsx-subtree-by-anchor') {
    return [
      `Find the JSX subtree in ${record.targetFile} matching ${record.targetSelector}.`,
      'Remove only the selected structural element or wrap it behind an explicit component contract decision.',
      'Preserve runtime module, metric, issue, and recommendation values outside the selected structural element.',
      'Record exact before/after patch text and a revert snippet before any source apply command is allowed.',
    ];
  }

  return [
    `Find the source anchor in ${record.targetFile} matching ${record.targetSelector}.`,
    'Draft the smallest structural edit that satisfies the selected preview intent.',
    'Preserve runtime data expressions and component state unless a later contract explicitly allows changing them.',
    'Record exact before/after patch text and a revert snippet before any source apply command is allowed.',
  ];
}

function selectorAnchorsFromSelector(
  selector: string,
): Array<{ attribute: string; value: string }> {
  const anchors: Array<{ attribute: string; value: string }> = [];
  const pattern = /\[(data-[A-Za-z0-9_-]+)\s*=\s*['"]([^'"]+)['"]\]/g;
  for (const match of selector.matchAll(pattern)) {
    anchors.push({ attribute: match[1], value: match[2] });
  }
  return anchors;
}

function sourceTextIncludesAnchor(
  sourceText: string,
  anchor: { attribute: string; value: string },
) {
  return (
    sourceText.includes(`${anchor.attribute}="${anchor.value}"`) ||
    sourceText.includes(`${anchor.attribute}='${anchor.value}'`)
  );
}
