import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const reportPath = path.join(evidenceRunDir, 'source-structure-map.json');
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

const generatedAt = new Date().toISOString();
const sourceBefore = await readFile(selectedDetailPath, 'utf8');
const selectorAnchors = [
  { attribute: 'data-component', value: 'selected-module-detail' },
  { attribute: 'data-slot', value: 'proposed-action' },
].map(anchor => ({
  ...anchor,
  foundInSource: sourceTextIncludesAnchor(sourceBefore, anchor),
}));
const foundCount = selectorAnchors.filter(anchor => anchor.foundInSource).length;
const sourceAnchorStatus =
  foundCount === selectorAnchors.length ? 'found' : foundCount === 0 ? 'missing' : 'partial';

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
      targetSelector: '[data-component="selected-module-detail"] [data-slot="proposed-action"]',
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
        'Structural proposals need a source-structure review map before coordinator-approved source operations can be considered.',
    },
  ],
  summary: {
    entryCount: 1,
    foundAnchorCount: sourceAnchorStatus === 'found' ? 1 : 0,
    partialAnchorCount: sourceAnchorStatus === 'partial' ? 1 : 0,
    missingAnchorCount: sourceAnchorStatus === 'missing' ? 1 : 0,
    sourceOperationCount: 0,
  },
  assertions: {
    allEntriesAreStructuralReview: true,
    allEntriesRemainReviewOnly: true,
    noSourceOperationsExposed: true,
    sourceApplyRemainsApprovalGated: true,
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports a read-only source structure map for structural proposals.',
    'Selector anchors are checked against React source text, but no source operation is produced.',
    'A later coordinator-approved source-structure packet must define concrete React/source edits before source apply.',
  ],
};

assert(
  sourceStructureMap.sourceApplyAllowed === false,
  'Source structure map must not allow source apply.',
);
assert(sourceStructureMap.writesSource === false, 'Source structure map must not write source.');
assert(
  sourceStructureMap.entries.every(entry => entry.status === 'review-only'),
  'Every entry must remain review-only.',
);
assert(
  sourceStructureMap.entries.every(entry => entry.sourceOperations.length === 0),
  'Source structure map must expose no source operations.',
);
assert(
  sourceStructureMap.entries[0].sourceAnchorStatus === 'found',
  'Selected detail structural anchors should be present in source.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure map smoke.',
);

await mkdir(evidenceRunDir, { recursive: true });
await writeFile(reportPath, `${JSON.stringify(sourceStructureMap, null, 2)}\n`, 'utf8');
console.log(`source structure map smoke exported: ${path.relative(repoRoot, reportPath)}`);
