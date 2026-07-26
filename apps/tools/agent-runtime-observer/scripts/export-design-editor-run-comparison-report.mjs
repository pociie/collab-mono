import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const artifactRoot = 'resources/artifacts/design-editor';
const runIndexPath = `${artifactRoot}/run-index.json`;
const outputJsonPath = `${artifactRoot}/run-comparison-report.json`;
const outputMdPath = `${artifactRoot}/run-comparison-report.md`;

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

function numericDelta(id, baselineCounts, comparisonCounts) {
  const baseline = baselineCounts?.[id] ?? null;
  const comparison = comparisonCounts?.[id] ?? null;
  return {
    id,
    baseline,
    comparison,
    delta:
      typeof baseline === 'number' && typeof comparison === 'number' ? comparison - baseline : null,
  };
}

function gateDelta(id, baselineGates, comparisonGates) {
  const baseline = baselineGates?.[id] ?? null;
  const comparison = comparisonGates?.[id] ?? null;
  return {
    id,
    baseline,
    comparison,
    changed: comparison !== null && baseline !== comparison,
  };
}

function scoreDelta(baselineScore, comparisonScore) {
  return {
    baselineStatus: baselineScore?.status ?? null,
    comparisonStatus: comparisonScore?.status ?? null,
    averageCurrentScoreDelta:
      typeof baselineScore?.averageCurrentScoreDelta === 'number' &&
      typeof comparisonScore?.averageCurrentScoreDelta === 'number'
        ? comparisonScore.averageCurrentScoreDelta - baselineScore.averageCurrentScoreDelta
        : null,
    averageMaskedVisualSimilarityDelta:
      typeof baselineScore?.averageMaskedVisualSimilarityDelta === 'number' &&
      typeof comparisonScore?.averageMaskedVisualSimilarityDelta === 'number'
        ? comparisonScore.averageMaskedVisualSimilarityDelta -
          baselineScore.averageMaskedVisualSimilarityDelta
        : null,
    averageDiffPercentDelta:
      typeof baselineScore?.averageDiffPercentDelta === 'number' &&
      typeof comparisonScore?.averageDiffPercentDelta === 'number'
        ? comparisonScore.averageDiffPercentDelta - baselineScore.averageDiffPercentDelta
        : null,
  };
}

function renderMarkdown(report) {
  const blockerLines = report.blockers.length
    ? report.blockers.map(blocker => `- ${blocker.id}: ${blocker.summary}`).join('\n')
    : '- none';
  const countLines = report.countDeltas.length
    ? report.countDeltas
        .map(
          delta =>
            `| ${delta.id} | ${delta.baseline ?? 'n/a'} | ${delta.comparison ?? 'n/a'} | ${delta.delta ?? 'n/a'} |`,
        )
        .join('\n')
    : '| n/a | n/a | n/a | n/a |';
  const gateLines = report.gateComparison.length
    ? report.gateComparison
        .map(
          delta =>
            `| ${delta.id} | ${delta.baseline ?? 'n/a'} | ${delta.comparison ?? 'n/a'} | ${delta.changed ? 'yes' : 'no'} |`,
        )
        .join('\n')
    : '| n/a | n/a | n/a | n/a |';

  return `# Design Editor Run Comparison Report

## Summary

| Field | Value |
|---|---|
| status | ${report.status} |
| strategy | ${report.strategy} |
| policy status | ${report.policyStatus} |
| baseline run | ${report.baselineRunId} |
| comparison run | ${report.comparisonRunId ?? 'none'} |

## Blockers

${blockerLines}

## Count Deltas

| Metric | Baseline | Comparison | Delta |
|---|---:|---:|---:|
${countLines}

## Gate Comparison

| Gate | Baseline | Comparison | Changed |
|---|---|---|---|
${gateLines}

## Score Comparison

| Metric | Value |
|---|---:|
| baseline status | ${report.scoreComparison.baselineStatus ?? 'n/a'} |
| comparison status | ${report.scoreComparison.comparisonStatus ?? 'n/a'} |
| average current score delta | ${report.scoreComparison.averageCurrentScoreDelta ?? 'n/a'} |
| average masked visual similarity delta | ${report.scoreComparison.averageMaskedVisualSimilarityDelta ?? 'n/a'} |
| average diff percent delta | ${report.scoreComparison.averageDiffPercentDelta ?? 'n/a'} |

## Evidence

| Artifact | Path |
|---|---|
| run index | ${report.evidence.runIndex} |
| baseline manifest | ${report.evidence.baselineManifest} |
| comparison manifest | ${report.evidence.comparisonManifest ?? 'n/a'} |
| baseline score delta comparison | ${report.evidence.baselineScoreDeltaComparison ?? 'n/a'} |
| comparison score delta comparison | ${report.evidence.comparisonScoreDeltaComparison ?? 'n/a'} |
`;
}

const runIndex = await readJson(runIndexPath);
const policy = runIndex.runComparisonPolicy;
const baselineRun = runIndex.runs.find(run => run.runId === policy.baselineRunId);
if (!baselineRun) {
  throw new Error(`Baseline run from comparison policy not found: ${policy.baselineRunId}`);
}

const comparisonRun = policy.selectedComparisonRunId
  ? runIndex.runs.find(run => run.runId === policy.selectedComparisonRunId)
  : null;
if (policy.selectedComparisonRunId && !comparisonRun) {
  throw new Error(`Selected comparison run not found: ${policy.selectedComparisonRunId}`);
}

const baselineScore = baselineRun.artifacts.scoreDeltaComparison
  ? await readJson(baselineRun.artifacts.scoreDeltaComparison)
  : null;
const comparisonScore = comparisonRun?.artifacts.scoreDeltaComparison
  ? await readJson(comparisonRun.artifacts.scoreDeltaComparison)
  : null;

const countKeys = [
  'requests',
  'tasks',
  'batches',
  'editableNodes',
  'previewPatches',
  'previewReviewAccepted',
  'livePreviewReviewSnapshots',
  'sourcePatchOperations',
  'responsibilityExtensionRecords',
  'lifecycleSupportedNodes',
  'validationChecks',
];
const gateKeys = [
  'validation',
  'sourceApproval',
  'approvalReadiness',
  'sourceApplyGuard',
  'sourceApplyWork',
  'visualAudit',
  'scoreDeltaComparison',
];

const report = {
  schemaVersion: 'design-editor-run-comparison-report/v1',
  id: `design-editor-run-comparison-${policy.baselineRunId}`,
  generatedAt: new Date().toISOString(),
  runIndexPath,
  status: comparisonRun ? 'compared' : 'blocked',
  strategy: policy.strategy,
  baselineRunId: policy.baselineRunId,
  comparisonRunId: comparisonRun?.runId || null,
  policyStatus: policy.status,
  requirements: policy.requirements,
  blockers: policy.blockers,
  countDeltas: countKeys.map(key => numericDelta(key, baselineRun.counts, comparisonRun?.counts)),
  gateComparison: gateKeys.map(key => gateDelta(key, baselineRun.gates, comparisonRun?.gates)),
  scoreComparison: scoreDelta(baselineScore, comparisonScore),
  evidence: {
    runIndex: runIndexPath,
    baselineManifest: baselineRun.artifacts.manifest,
    comparisonManifest: comparisonRun?.artifacts.manifest || null,
    baselineScoreDeltaComparison: baselineRun.artifacts.scoreDeltaComparison || null,
    comparisonScoreDeltaComparison: comparisonRun?.artifacts.scoreDeltaComparison || null,
  },
};

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));
console.log(`design editor run comparison report exported: ${outputJsonPath}`);
