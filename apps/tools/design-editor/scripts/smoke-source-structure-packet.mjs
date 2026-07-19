import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const reportPath = path.join(evidenceRunDir, 'source-structure-packet.json');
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

function anchorStatusFromSource(sourceText, anchors) {
  const resolved = anchors.map(anchor => ({
    ...anchor,
    foundInSource: sourceTextIncludesAnchor(sourceText, anchor),
  }));
  const foundCount = resolved.filter(anchor => anchor.foundInSource).length;
  return {
    selectorAnchors: resolved,
    sourceAnchorStatus:
      foundCount === resolved.length ? 'found' : foundCount === 0 ? 'missing' : 'partial',
  };
}

function confidenceFromAnchorStatus(status) {
  if (status === 'found') return 'high';
  if (status === 'partial') return 'medium';
  return 'low';
}

const generatedAt = new Date().toISOString();
const sourceBefore = await readFile(selectedDetailPath, 'utf8');
const targetSelector = '[data-component="selected-module-detail"] [data-slot="proposed-action"]';
const { selectorAnchors, sourceAnchorStatus } = anchorStatusFromSource(sourceBefore, [
  { attribute: 'data-component', value: 'selected-module-detail' },
  { attribute: 'data-slot', value: 'proposed-action' },
]);

const proposalReview = {
  schemaVersion: 'design-editor/structural-proposal-review/v1',
  id: `structural-proposal-review-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt,
  sourceApplyAllowed: false,
  writesSource: false,
  proposals: [
    {
      candidateId: 'candidate-selected-detail-remove-action',
      nodeId: 'selected-module-detail',
      targetSelector,
      targetFile: selectedDetailFile,
      operationKind: 'attribute-toggle',
      property: 'data-design-structural-proposal',
      value: 'remove',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      requiredDecision: 'source-structure-mapping-required',
      recommendedNextPacket: 'source-structure-review',
      sourceOperations: [],
      reason:
        'Structural proposals are captured as preview evidence only until coordinator approval maps them to source work.',
    },
  ],
};

const sourceStructureMap = {
  schemaVersion: 'design-editor/source-structure-map/v1',
  id: `source-structure-map-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt,
  sourceApplyAllowed: false,
  writesSource: false,
  entries: [
    {
      candidateId: 'candidate-selected-detail-remove-action',
      nodeId: 'selected-module-detail',
      targetSelector,
      targetFile: selectedDetailFile,
      operationKind: 'attribute-toggle',
      property: 'data-design-structural-proposal',
      value: 'remove',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'review-only',
      selectorAnchors,
      sourceAnchorStatus,
      recommendedNextPacket: 'source-structure-review',
      sourceOperations: [],
      reason:
        'Selector anchors can be checked before a coordinator maps this structural proposal to source work.',
    },
  ],
};

const packet = {
  schemaVersion: 'design-editor/source-structure-packet/v1',
  id: `source-structure-packet-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt,
  status: 'requires-coordinator-approval',
  sourceApplyAllowed: false,
  writesSource: false,
  proposalReviewId: proposalReview.id,
  sourceStructureMapId: sourceStructureMap.id,
  records: [
    {
      candidateId: 'candidate-selected-detail-remove-action',
      nodeId: 'selected-module-detail',
      targetSelector,
      targetFile: selectedDetailFile,
      requestedChange: 'remove',
      proposalStatus: 'blocked',
      sourceAnchorStatus,
      anchorConfidence: confidenceFromAnchorStatus(sourceAnchorStatus),
      requiredDecision: 'source-structure-mapping-required',
      recommendedNextPacket: 'source-structure-approval',
      sourceOperations: [],
      reason: `Structural proposal requires coordinator mapping before source work. Anchor status: ${sourceAnchorStatus}.`,
    },
  ],
  summary: {
    recordCount: 1,
    highConfidenceCount: sourceAnchorStatus === 'found' ? 1 : 0,
    mediumConfidenceCount: sourceAnchorStatus === 'partial' ? 1 : 0,
    lowConfidenceCount: sourceAnchorStatus === 'missing' ? 1 : 0,
    sourceOperationCount: 0,
  },
  decisionBoundary: {
    requiredCoordinatorAction: 'map-accepted-structure-to-source-operations',
    allowedNextActions: [
      'approve-source-structure-mapping',
      'defer-source-structure-mapping',
      'reject-source-structure-mapping',
    ],
    blockedActions: ['write-source', 'mutate-source-apply-work', 'auto-approve-preview-structure'],
  },
  assertions: {
    proposalReviewReferenced: true,
    sourceStructureMapReferenced: true,
    allRecordsRequireCoordinatorDecision: true,
    allRecordsHaveAnchorEvidence: sourceAnchorStatus !== 'missing',
    noSourceOperationsExposed: true,
    sourceApplyRemainsApprovalGated: true,
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports the coordinator-facing source-structure packet shape.',
    'The packet combines structural proposal intent with source anchor evidence, but it exposes no source operations.',
    'A future approval packet must define concrete React/source operations and a revert plan before source apply can be considered.',
  ],
};

assert(packet.sourceApplyAllowed === false, 'Source structure packet must not allow source apply.');
assert(packet.writesSource === false, 'Source structure packet must not write source.');
assert(
  packet.status === 'requires-coordinator-approval',
  'Source structure packet must require coordinator approval.',
);
assert(packet.records.length === 1, 'Source structure packet must contain one synthetic record.');
assert(
  packet.records.every(record => record.sourceOperations.length === 0),
  'Source structure packet must expose no source operations.',
);
assert(
  packet.records[0].sourceAnchorStatus === 'found',
  'Selected detail source structure anchors should be present in source.',
);
assert(
  packet.decisionBoundary.blockedActions.includes('write-source'),
  'Source writes must remain blocked.',
);
assert(
  packet.assertions.sourceApplyRemainsApprovalGated === true,
  'Source apply must remain approval-gated.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure packet smoke.',
);

await mkdir(evidenceRunDir, { recursive: true });
await writeFile(reportPath, `${JSON.stringify(packet, null, 2)}\n`, 'utf8');
console.log(`source structure packet smoke exported: ${path.relative(repoRoot, reportPath)}`);
