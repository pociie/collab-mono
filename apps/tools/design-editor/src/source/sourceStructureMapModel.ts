import type { SourcePatchCandidate } from './sourceCandidateModel';

export type SourceStructureAnchorStatus = 'found' | 'partial' | 'missing';

export type SourceStructureMapEntry = {
  candidateId: string;
  nodeId: string;
  targetSelector: string;
  targetFile: string;
  operationKind: SourcePatchCandidate['operationKind'];
  property?: string;
  value?: string;
  guardrailLevel: 'structural-review';
  sourceRisk: 'high';
  status: 'review-only';
  selectorAnchors: Array<{
    attribute: string;
    value: string;
    foundInSource: boolean;
  }>;
  sourceAnchorStatus: SourceStructureAnchorStatus;
  recommendedNextPacket: 'source-structure-review';
  sourceOperations: [];
  reason: string;
};

export type SourceStructureMap = {
  schemaVersion: 'design-editor/source-structure-map/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceApplyAllowed: false;
  writesSource: false;
  entries: SourceStructureMapEntry[];
  summary: {
    entryCount: number;
    foundAnchorCount: number;
    partialAnchorCount: number;
    missingAnchorCount: number;
    sourceOperationCount: 0;
  };
  assertions: {
    allEntriesAreStructuralReview: boolean;
    allEntriesRemainReviewOnly: boolean;
    noSourceOperationsExposed: boolean;
    sourceApplyRemainsApprovalGated: true;
  };
  notes: string[];
};

export function sourceStructureMapFromCandidates(
  candidates: SourcePatchCandidate[],
  sourceFiles: Record<string, string>,
  options: { runId: string; generatedAt: string; id?: string },
): SourceStructureMap {
  const entries = candidates
    .filter(candidate => candidate.guardrailLevel === 'structural-review')
    .map(candidate => sourceStructureEntryFromCandidate(candidate, sourceFiles));

  return {
    schemaVersion: 'design-editor/source-structure-map/v1',
    id: options.id ?? `source-structure-map-${options.runId}`,
    runId: options.runId,
    generatedAt: options.generatedAt,
    sourceApplyAllowed: false,
    writesSource: false,
    entries,
    summary: {
      entryCount: entries.length,
      foundAnchorCount: entries.filter(entry => entry.sourceAnchorStatus === 'found').length,
      partialAnchorCount: entries.filter(entry => entry.sourceAnchorStatus === 'partial').length,
      missingAnchorCount: entries.filter(entry => entry.sourceAnchorStatus === 'missing').length,
      sourceOperationCount: 0,
    },
    assertions: {
      allEntriesAreStructuralReview: entries.every(
        entry => entry.guardrailLevel === 'structural-review',
      ),
      allEntriesRemainReviewOnly: entries.every(entry => entry.status === 'review-only'),
      noSourceOperationsExposed: entries.every(entry => entry.sourceOperations.length === 0),
      sourceApplyRemainsApprovalGated: true,
    },
    notes: [
      'Source structure maps are read-only review artifacts.',
      'Selector anchors can help the coordinator decide whether a structural proposal has a stable React/source target.',
      'A later source-structure packet must still approve concrete source operations before source apply can be considered.',
    ],
  };
}

function sourceStructureEntryFromCandidate(
  candidate: SourcePatchCandidate,
  sourceFiles: Record<string, string>,
): SourceStructureMapEntry {
  const targetFile = candidate.targetFile ?? '';
  const sourceText = sourceFiles[targetFile] ?? '';
  const selectorAnchors = selectorAnchorsFromSelector(candidate.targetSelector).map(anchor => ({
    ...anchor,
    foundInSource: sourceTextIncludesAnchor(sourceText, anchor),
  }));
  const foundCount = selectorAnchors.filter(anchor => anchor.foundInSource).length;
  const sourceAnchorStatus: SourceStructureAnchorStatus =
    selectorAnchors.length === 0 || foundCount === 0
      ? 'missing'
      : foundCount === selectorAnchors.length
        ? 'found'
        : 'partial';

  return {
    candidateId: candidate.id,
    nodeId: candidate.nodeId,
    targetSelector: candidate.targetSelector,
    targetFile,
    operationKind: candidate.operationKind,
    property: candidate.property,
    value: candidate.value,
    guardrailLevel: 'structural-review',
    sourceRisk: 'high',
    status: 'review-only',
    selectorAnchors,
    sourceAnchorStatus,
    recommendedNextPacket: 'source-structure-review',
    sourceOperations: [],
    reason: candidate.reason,
  };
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
