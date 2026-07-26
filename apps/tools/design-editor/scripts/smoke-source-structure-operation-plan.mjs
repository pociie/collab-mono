import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const sourceStructurePacketPath = path.join(evidenceRunDir, 'source-structure-packet.json');
const decisionPacketPath = path.join(evidenceRunDir, 'source-structure-decision-packet.json');
const reportPath = path.join(evidenceRunDir, 'source-structure-operation-plan.json');
const selectedDetailFile =
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx';
const selectedDetailPath = path.join(repoRoot, selectedDetailFile);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function sourceTextIncludesAnchor(sourceText, anchor) {
  return (
    sourceText.includes(`${anchor.attribute}="${anchor.value}"`) ||
    sourceText.includes(`${anchor.attribute}='${anchor.value}'`)
  );
}

function selectorAnchorsFromSelector(selector) {
  const anchors = [];
  const pattern = /\[(data-[A-Za-z0-9_-]+)\s*=\s*['"]([^'"]+)['"]\]/g;
  for (const match of selector.matchAll(pattern)) {
    anchors.push({ attribute: match[1], value: match[2] });
  }
  return anchors;
}

await mkdir(evidenceRunDir, { recursive: true });

const [sourceStructurePacket, decisionPacket, sourceBefore] = await Promise.all([
  readFile(sourceStructurePacketPath, 'utf8').then(JSON.parse),
  readFile(decisionPacketPath, 'utf8').then(JSON.parse),
  readFile(selectedDetailPath, 'utf8'),
]);

assert(
  sourceStructurePacket.schemaVersion === 'design-editor/source-structure-packet/v1',
  'source-structure-packet.json must use design-editor/source-structure-packet/v1.',
);
assert(
  decisionPacket.schemaVersion === 'design-editor/source-structure-decision-packet/v1',
  'source-structure-decision-packet.json must use design-editor/source-structure-decision-packet/v1.',
);
assert(
  decisionPacket.sourceStructurePacketId === sourceStructurePacket.id,
  'Decision packet must reference source structure packet.',
);
assert(
  sourceStructurePacket.runId === evidenceRunId,
  'Source structure packet must belong to the evidence run.',
);
assert(decisionPacket.runId === evidenceRunId, 'Decision packet must belong to the evidence run.');

const approvedDecision = decisionPacket.availableDecisions.find(
  item => item.id === 'approve-source-structure-mapping' && item.allowed === true,
);
const canPlanOperations =
  Boolean(approvedDecision) &&
  decisionPacket.assertions.sourceStructureEvidencePassed === true &&
  decisionPacket.assertions.approvedDecisionDoesNotCreateSourceOperations === true;

const operations = canPlanOperations
  ? sourceStructurePacket.records.map(record => {
      const anchorSearch = selectorAnchorsFromSelector(record.targetSelector).map(anchor => ({
        ...anchor,
        foundInSource: sourceTextIncludesAnchor(sourceBefore, anchor),
      }));
      return {
        id: `operation-${record.candidateId}`,
        candidateId: record.candidateId,
        nodeId: record.nodeId,
        targetFile: record.targetFile,
        targetSelector: record.targetSelector,
        operationType:
          record.requestedChange === 'remove'
            ? 'remove-jsx-subtree-by-anchor'
            : 'manual-structure-edit',
        status: 'draft',
        sourceAnchorStatus: record.sourceAnchorStatus,
        anchorConfidence: record.anchorConfidence,
        anchorSearch,
        implementationSteps: [
          `Find the JSX subtree in ${record.targetFile} matching ${record.targetSelector}.`,
          'Remove only the selected structural element or wrap it behind an explicit component contract decision.',
          'Preserve runtime module, metric, issue, and recommendation values outside the selected structural element.',
          'Record exact before/after patch text and a revert snippet before any source apply command is allowed.',
        ],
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
    })
  : [];

const report = {
  schemaVersion: 'design-editor/source-structure-operation-plan/v1',
  id: `source-structure-operation-plan-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt: new Date().toISOString(),
  status: canPlanOperations ? 'ready-for-coordinator-review' : 'blocked-by-decision',
  sourceStructureDecisionPacketId: decisionPacket.id,
  sourceStructurePacketId: sourceStructurePacket.id,
  sourceApplyAllowed: false,
  writesSource: false,
  mutatesSourceApplyWork: false,
  operations,
  summary: {
    operationCount: operations.length,
    reversibleOperationCount: operations.filter(operation => operation.revertPlan.required).length,
    blockedOperationCount: canPlanOperations ? 0 : sourceStructurePacket.records.length,
    sourceWriteCount: 0,
  },
  assertions: {
    referencesDecisionPacket: decisionPacket.sourceStructurePacketId === sourceStructurePacket.id,
    referencesSourceStructurePacket:
      sourceStructurePacket.schemaVersion === 'design-editor/source-structure-packet/v1',
    approvedMappingDecisionPresent: Boolean(approvedDecision),
    noSourceWrites: operations.every(operation => operation.writesSource === false),
    noSourceApplyWorkMutation: operations.every(
      operation => operation.mutatesSourceApplyWork === false,
    ),
    allOperationsHaveRevertPlan: operations.every(operation => operation.revertPlan.required),
    dynamicDataPreserved: operations.every(
      operation => operation.dynamicDataPolicy === 'preserve-runtime-values',
    ),
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports a source-structure operation plan as a review artifact only.',
    'The plan records draft source-edit intent and revert requirements but does not write source or source-apply work.',
    'A future source apply packet must still record exact patch text, approval, and revert evidence before any destructive write.',
  ],
};

assert(
  report.status === 'ready-for-coordinator-review',
  'Operation plan should be ready for review for this approved mapping evidence.',
);
assert(
  report.operations.length === 1,
  'Operation plan should contain one draft structural operation.',
);
assert(
  report.operations.every(operation => operation.sourceApplyAllowed === false),
  'Operations must not allow source apply.',
);
assert(
  report.operations.every(operation => operation.writesSource === false),
  'Operations must not write source.',
);
assert(
  report.operations.every(operation => operation.mutatesSourceApplyWork === false),
  'Operations must not mutate source apply work.',
);
assert(
  report.operations.every(operation => operation.revertPlan.required === true),
  'Every operation must include a required revert plan.',
);
assert(
  report.operations.every(operation => operation.dynamicDataPolicy === 'preserve-runtime-values'),
  'Operations must preserve runtime data.',
);
assert(
  report.operations[0].anchorSearch.some(
    anchor =>
      anchor.attribute === 'data-slot' &&
      anchor.value === 'proposed-action' &&
      anchor.foundInSource,
  ),
  'Operation plan must find the proposed-action anchor in source.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure operation plan smoke.',
);

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`source structure operation plan exported: ${path.relative(repoRoot, reportPath)}`);
