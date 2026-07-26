import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const scorecardPath = path.join(
  repoRoot,
  'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json',
);

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readJsonIfExists(filePath) {
  try {
    return await readJson(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function round(value) {
  return Number(value.toFixed(2));
}

function average(values) {
  if (!values.length) return 0;
  return round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

const [tasks, sourcePlan, sourceApproval, sourceApplyReport, sourceRevertReport, scorecard] =
  await Promise.all([
    readJsonIfExists(path.join(runDir, 'edit-tasks.json')),
    readJson(path.join(runDir, 'source-patch-plan.json')),
    readJson(path.join(runDir, 'source-apply-approval.json')),
    readJsonIfExists(path.join(runDir, 'source-apply-work-report.json')).then(
      report => report ?? readJson(path.join(runDir, 'source-apply-report.json')),
    ),
    readJsonIfExists(path.join(runDir, 'source-apply-work-revert-report.json')).then(
      report => report ?? readJsonIfExists(path.join(runDir, 'source-revert-report.json')),
    ),
    readJson(scorecardPath),
  ]);

const [liveQueueSnapshot, sourceApplyWorkPackets] = await Promise.all([
  readJsonIfExists(path.join(runDir, 'live-queue-snapshot.json')),
  readJsonIfExists(path.join(runDir, 'source-apply-work-packets.json')),
]);
const targetNodeIds = [
  ...new Set(
    [
      ...(tasks ?? []).map(task => task.targetNodeId),
      ...(liveQueueSnapshot?.snapshot?.tasks ?? []).map(task => task.targetNodeId),
      ...(sourceApplyWorkPackets?.packets ?? []).map(packet => packet.targetNodeId),
    ].filter(Boolean),
  ),
];
if (targetNodeIds.length === 0) {
  throw new Error(
    'Score delta export requires at least one target node from edit-tasks.json, live-queue-snapshot.json, or source-apply-work-packets.json.',
  );
}
const scorecardEntries = new Map(scorecard.scorecard.map(entry => [entry.id, entry]));
const components = targetNodeIds.map(nodeId => {
  const entry = scorecardEntries.get(nodeId);
  if (!entry) {
    return {
      id: nodeId,
      status: 'missing-scorecard-entry',
      currentScore: null,
      maskedVisualSimilarity: null,
      diffPercent: null,
      structuralContractScore: null,
      layoutRatioScore: null,
      componentIdentityCoverageScore: null,
    };
  }

  return {
    id: nodeId,
    status: 'measured',
    currentScore: entry.score,
    maskedVisualSimilarity:
      entry.scoreDimensions?.maskedVisualSimilarity?.similarityPercent ?? null,
    diffPercent: entry.scoreDimensions?.maskedVisualSimilarity?.diffPercent ?? null,
    structuralContractScore: entry.scoreDimensions?.structuralContract?.score ?? null,
    layoutRatioScore: entry.scoreDimensions?.layoutRatioContract?.score ?? null,
    componentIdentityCoverageScore: entry.scoreDimensions?.componentIdentityCoverage?.score ?? null,
  };
});

const measuredComponents = components.filter(component => component.status === 'measured');
const summary = {
  schemaVersion: 'score-delta-summary/v1',
  id: 'score-delta-summary-initial-preview-scaffold',
  runId,
  sourcePatchPlanId: sourcePlan.id,
  sourceApprovalId: sourceApproval.id,
  sourceApplyReportId: sourceApplyReport.id,
  sourceRevertReportId: sourceRevertReport?.id ?? 'not-recorded-non-reverted-apply',
  scorecardPath: path.relative(repoRoot, scorecardPath),
  scorecardGeneratedAt: scorecard.generatedAt,
  status:
    sourceApproval.status === 'approved' && sourceApplyReport.mode === 'apply'
      ? 'source-applied'
      : 'no-source-apply',
  measuredComponentCount: measuredComponents.length,
  targetComponentCount: targetNodeIds.length,
  averageCurrentScore: average(measuredComponents.map(component => component.currentScore)),
  averageMaskedVisualSimilarity: average(
    measuredComponents
      .map(component => component.maskedVisualSimilarity)
      .filter(value => typeof value === 'number'),
  ),
  averageDiffPercent: average(
    measuredComponents
      .map(component => component.diffPercent)
      .filter(value => typeof value === 'number'),
  ),
  changedOperations: sourceApplyReport.changedOperations ?? 0,
  revertChangedOperations: sourceRevertReport?.changedOperations ?? 0,
  components,
  notes: [
    'This summary reads the current visual parity scorecard and records the pilot components covered by the design editor run.',
    'Delta is marked no-source-apply until source-apply-approval.json approves apply mode and a source apply report is generated in apply mode.',
    'Dynamic runtime values remain excluded by the visual parity masking contracts.',
    sourceRevertReport
      ? 'A revert report exists for audit context, but post-apply visual validation should be captured before destructive revert.'
      : 'No revert report was used for this post-apply summary; the apply state is expected to remain non-reverted during visual capture.',
  ],
};

const statusNote =
  summary.status === 'source-applied'
    ? 'Source changes have been applied for this run, so this summary records the post-apply visual parity state for editable pilot components.'
    : 'Source changes have not been destructively applied in this run, so this summary records the current visual parity baseline for the editable pilot components.';

const markdown = `# Score Delta

Status: \`${summary.status}\`

${statusNote}

## Summary

- scorecard generated at: \`${summary.scorecardGeneratedAt}\`
- measured components: \`${summary.measuredComponentCount}/${summary.targetComponentCount}\`
- average current score: \`${summary.averageCurrentScore}\`
- average masked visual similarity: \`${summary.averageMaskedVisualSimilarity}%\`
- average diff percent: \`${summary.averageDiffPercent}%\`
- source apply changed operations: \`${summary.changedOperations}\`
- source revert changed operations: \`${summary.revertChangedOperations}\`

## Components

| Component | Score | Masked Similarity | Diff |
|---|---:|---:|---:|
${summary.components
  .map(component => {
    const score = component.currentScore ?? 'n/a';
    const similarity =
      component.maskedVisualSimilarity == null ? 'n/a' : `${component.maskedVisualSimilarity}%`;
    const diff = component.diffPercent == null ? 'n/a' : `${component.diffPercent}%`;
    return `| \`${component.id}\` | ${score} | ${similarity} | ${diff} |`;
  })
  .join('\n')}

## Notes

${summary.notes.map(note => `- ${note}`).join('\n')}
`;

await writeFile(
  path.join(runDir, 'score-delta-summary.json'),
  `${JSON.stringify(summary, null, 2)}\n`,
);
await writeFile(path.join(runDir, 'score-delta.md'), markdown);

console.log(
  `score delta summary exported: ${path.relative(repoRoot, path.join(runDir, 'score-delta-summary.json'))}`,
);
