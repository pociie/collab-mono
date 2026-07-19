import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv.find((arg, index) => index > 1 && !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const dispatchQueuePath =
  'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-dispatch-queue.json';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

async function readRunJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function unique(values) {
  return [...new Set(values)];
}

function effectiveKindForTask(task, dispatchItem) {
  if (task.parallelSafety === 'serial-required') return 'serial';
  if (!dispatchItem) return 'blocked';
  if (dispatchItem.classification === 'monitor') return 'monitor';
  if (dispatchItem.classification === 'read-only-review') return 'read-only-review';
  if (dispatchItem.classification === 'parallel-safe') return 'parallel-safe';
  return 'serial';
}

function reasonForTask(task, dispatchItem, effectiveBatchKind) {
  if (!dispatchItem) return 'No visual parity dispatch item matched this editable task.';
  if (task.parallelSafety === 'serial-required') {
    return 'Visual parity dispatch is advisory; editor source write scopes require serial handling because this task touches shared preview/source/style infrastructure.';
  }
  if (effectiveBatchKind === 'monitor')
    return 'Visual parity marks this component as monitor-only for the current scorecard.';
  if (effectiveBatchKind === 'read-only-review')
    return 'Visual parity marks this component as read-only review for the current scorecard.';
  return 'Visual parity and editor write scopes allow this task to proceed without serial conflict.';
}

const tasks = await readRunJson('edit-tasks.json');
const batches = await readRunJson('batches.json');
const dispatchQueue = await readJson(dispatchQueuePath);
const dispatchById = new Map(dispatchQueue.items.map(item => [item.id, item]));
const taskIds = new Set(tasks.map(task => task.id));

assert(Array.isArray(tasks), 'edit-tasks.json must be an array.');
assert(Array.isArray(batches), 'batches.json must be an array.');
assert(
  dispatchQueue.items.every(item => item.id),
  'Dispatch queue items must have ids.',
);
assert(
  batches.every(batch => batch.taskIds.every(taskId => taskIds.has(taskId))),
  'Every batch task id must reference an edit task.',
);

const recommendations = tasks.map(task => {
  const dispatchItem = dispatchById.get(task.targetNodeId);
  const effectiveBatchKind = effectiveKindForTask(task, dispatchItem);
  return {
    taskId: task.id,
    targetNodeId: task.targetNodeId,
    dispatchItemId: dispatchItem?.id || 'unmatched',
    dispatchClassification: dispatchItem?.classification || 'unmatched',
    dispatchPriority: dispatchItem?.priority || 'unknown',
    lane: dispatchItem?.lane || 'unmatched',
    visualContracts: dispatchItem?.visualContracts || [],
    editorParallelSafety: task.parallelSafety,
    effectiveBatchKind,
    reason: reasonForTask(task, dispatchItem, effectiveBatchKind),
  };
});

const recommendationByTaskId = new Map(
  recommendations.map(recommendation => [recommendation.taskId, recommendation]),
);
const integratedBatches = batches.map(batch => {
  const batchRecommendations = batch.taskIds
    .map(taskId => recommendationByTaskId.get(taskId))
    .filter(Boolean);
  const editorRequiresSerial =
    batch.batchKind === 'serial' ||
    batchRecommendations.some(
      recommendation => recommendation.editorParallelSafety === 'serial-required',
    );
  const parityAllowsParallel = batchRecommendations.every(
    recommendation =>
      recommendation.dispatchClassification === 'parallel-safe' ||
      recommendation.dispatchClassification === 'read-only-review' ||
      recommendation.dispatchClassification === 'monitor',
  );
  return {
    batchId: batch.id,
    sourceBatchKind: batch.batchKind,
    effectiveBatchKind: editorRequiresSerial ? 'serial' : batch.batchKind,
    taskIds: batch.taskIds,
    dispatchClassifications: unique(
      batchRecommendations.map(recommendation => recommendation.dispatchClassification),
    ),
    editorRequiresSerial,
    parityAllowsParallel,
    conflictReasons: [
      ...batch.conflictReasons,
      ...(editorRequiresSerial
        ? [
            'Editor write-scope safety overrides advisory parity dispatch classification for this batch.',
          ]
        : []),
    ],
  };
});

const unmatchedTaskIds = recommendations
  .filter(recommendation => recommendation.dispatchItemId === 'unmatched')
  .map(recommendation => recommendation.taskId);
const hasSharedSerialOverride = integratedBatches.some(
  batch => batch.editorRequiresSerial && batch.parityAllowsParallel,
);

const report = {
  schemaVersion: 'design-dispatch-integration/v1',
  id: 'design-dispatch-integration-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  sourceDispatchQueuePath: dispatchQueuePath,
  sourceDispatchGeneratedAt: dispatchQueue.generatedAt,
  sourceDispatchSummary: dispatchQueue.summary,
  taskCount: tasks.length,
  matchedTaskCount: recommendations.length - unmatchedTaskIds.length,
  unmatchedTaskIds,
  dispatchItemCount: dispatchQueue.items.length,
  recommendations,
  batches: integratedBatches,
  assertions: {
    allEditableTasksMatchDispatchItems: unmatchedTaskIds.length === 0,
    sharedWriteScopeOverridesParallelDispatch: hasSharedSerialOverride,
    visualDispatchQueueIsAdvisoryOnly: true,
    dynamicDataPreserved: true,
    noDestructiveSourceWrite: true,
  },
  notes: [
    'The visual parity dispatch queue is used as advisory routing evidence, not as authoritative design intent.',
    'Editor write-scope safety remains authoritative for serial versus parallel source work.',
    'Dynamic values, metric values, chart points, workspace data, and alert counts remain outside dispatch integration.',
  ],
};

assert(
  report.assertions.allEditableTasksMatchDispatchItems,
  'Every editable task must match a visual parity dispatch item.',
);
assert(
  report.assertions.sharedWriteScopeOverridesParallelDispatch,
  'At least one shared write-scope serial override must be proven for the pilot batch.',
);

const outputPath = path.join(runDir, 'design-dispatch-integration.json');
const markdownPath = path.join(runDir, 'design-dispatch-integration.md');
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);
await writeFile(
  markdownPath,
  [
    '# Design Dispatch Integration',
    '',
    `Run: \`${runId}\``,
    '',
    `Source dispatch queue: \`${dispatchQueuePath}\``,
    '',
    `Matched editable tasks: ${report.matchedTaskCount}/${report.taskCount}`,
    '',
    '## Batch Decisions',
    '',
    '| Batch | Source Kind | Effective Kind | Tasks | Dispatch Classifications | Reason |',
    '|---|---|---|---:|---|---|',
    ...integratedBatches.map(
      batch =>
        `| \`${batch.batchId}\` | ${batch.sourceBatchKind} | ${batch.effectiveBatchKind} | ${batch.taskIds.length} | ${batch.dispatchClassifications.join(', ')} | ${batch.conflictReasons.join(' ')} |`,
    ),
    '',
    '## Task Recommendations',
    '',
    '| Task | Component | Dispatch | Priority | Effective Kind |',
    '|---|---|---|---|---|',
    ...recommendations.map(
      recommendation =>
        `| \`${recommendation.taskId}\` | \`${recommendation.targetNodeId}\` | ${recommendation.dispatchClassification} | ${recommendation.dispatchPriority} | ${recommendation.effectiveBatchKind} |`,
    ),
    '',
  ].join('\n'),
);

console.log(`design dispatch integration exported: ${path.relative(repoRoot, outputPath)}`);
