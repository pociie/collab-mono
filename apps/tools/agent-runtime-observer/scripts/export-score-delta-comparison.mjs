import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);
const shouldResetBaseline = args.includes('--reset-baseline');
const runId = args.find(arg => !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const summaryPath = path.join(runDir, 'score-delta-summary.json');
const baselinePath = path.join(runDir, 'score-delta-baseline.json');
const comparisonPath = path.join(runDir, 'score-delta-comparison.json');
const comparisonMarkdownPath = path.join(runDir, 'score-delta-comparison.md');

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function round(value) {
  return Number(value.toFixed(2));
}

function byId(items) {
  return new Map(items.map(item => [item.id, item]));
}

const current = await readJson(summaryPath);

if (shouldResetBaseline || !(await exists(baselinePath))) {
  const baseline = {
    schemaVersion: 'score-delta-baseline/v1',
    id: 'score-delta-baseline-initial-preview-scaffold',
    runId,
    capturedAt: new Date().toISOString(),
    sourceSummaryId: current.id,
    scorecardGeneratedAt: current.scorecardGeneratedAt,
    averageCurrentScore: current.averageCurrentScore,
    averageMaskedVisualSimilarity: current.averageMaskedVisualSimilarity,
    averageDiffPercent: current.averageDiffPercent,
    components: current.components.map(component => ({
      id: component.id,
      currentScore: component.currentScore,
      maskedVisualSimilarity: component.maskedVisualSimilarity,
      diffPercent: component.diffPercent,
    })),
    notes: [
      shouldResetBaseline
        ? 'Baseline was reset from the current score delta summary.'
        : 'Baseline was initialized from the first available score delta summary.',
      'Use this baseline to compare post-apply score movement in later design editor runs.',
    ],
  };
  await writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`);
}

const baseline = await readJson(baselinePath);
const baselineComponents = byId(baseline.components);
const componentDeltas = current.components.map(component => {
  const before = baselineComponents.get(component.id);
  const currentScoreDelta =
    before?.currentScore == null || component.currentScore == null
      ? null
      : round(component.currentScore - before.currentScore);
  const maskedVisualSimilarityDelta =
    before?.maskedVisualSimilarity == null || component.maskedVisualSimilarity == null
      ? null
      : round(component.maskedVisualSimilarity - before.maskedVisualSimilarity);
  const diffPercentDelta =
    before?.diffPercent == null || component.diffPercent == null
      ? null
      : round(component.diffPercent - before.diffPercent);

  return {
    id: component.id,
    status: before ? 'compared' : 'missing-baseline',
    currentScoreDelta,
    maskedVisualSimilarityDelta,
    diffPercentDelta,
  };
});

const averageCurrentScoreDelta = round(current.averageCurrentScore - baseline.averageCurrentScore);
const averageMaskedVisualSimilarityDelta = round(
  current.averageMaskedVisualSimilarity - baseline.averageMaskedVisualSimilarity,
);
const averageDiffPercentDelta = round(current.averageDiffPercent - baseline.averageDiffPercent);
const sourceApplied = current.status === 'source-applied';
const status = !sourceApplied
  ? 'no-source-apply'
  : averageMaskedVisualSimilarityDelta > 0 || averageDiffPercentDelta < 0
    ? 'improved'
    : averageMaskedVisualSimilarityDelta < 0 || averageDiffPercentDelta > 0
      ? 'regressed'
      : 'unchanged';

const comparison = {
  schemaVersion: 'score-delta-comparison/v1',
  id: 'score-delta-comparison-initial-preview-scaffold',
  runId,
  baselineId: baseline.id,
  currentSummaryId: current.id,
  status,
  sourceApplyStatus: current.status,
  baselineScorecardGeneratedAt: baseline.scorecardGeneratedAt,
  currentScorecardGeneratedAt: current.scorecardGeneratedAt,
  averageCurrentScoreDelta,
  averageMaskedVisualSimilarityDelta,
  averageDiffPercentDelta,
  componentDeltas,
  notes: [
    sourceApplied
      ? 'Source apply has been recorded, so score movement can be interpreted as a post-apply comparison.'
      : 'Source apply has not been recorded; this comparison establishes the baseline contract and should not be interpreted as improvement or regression.',
    'Negative diff percent movement is generally favorable; positive masked visual similarity movement is generally favorable.',
  ],
};

const markdown = `# Score Delta Comparison

Status: \`${comparison.status}\`

## Summary

- baseline scorecard: \`${comparison.baselineScorecardGeneratedAt}\`
- current scorecard: \`${comparison.currentScorecardGeneratedAt}\`
- average score delta: \`${comparison.averageCurrentScoreDelta}\`
- average masked similarity delta: \`${comparison.averageMaskedVisualSimilarityDelta}%\`
- average diff percent delta: \`${comparison.averageDiffPercentDelta}%\`

## Components

| Component | Score Delta | Similarity Delta | Diff Delta |
|---|---:|---:|---:|
${comparison.componentDeltas
  .map(delta => {
    const score = delta.currentScoreDelta ?? 'n/a';
    const similarity =
      delta.maskedVisualSimilarityDelta == null ? 'n/a' : `${delta.maskedVisualSimilarityDelta}%`;
    const diff = delta.diffPercentDelta == null ? 'n/a' : `${delta.diffPercentDelta}%`;
    return `| \`${delta.id}\` | ${score} | ${similarity} | ${diff} |`;
  })
  .join('\n')}

## Notes

${comparison.notes.map(note => `- ${note}`).join('\n')}
`;

await writeFile(comparisonPath, `${JSON.stringify(comparison, null, 2)}\n`);
await writeFile(comparisonMarkdownPath, markdown);

console.log(`score delta comparison exported: ${path.relative(repoRoot, comparisonPath)}`);
