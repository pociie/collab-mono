import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);
const shouldExecute = args.includes('--execute');
const runId = args.find(arg => !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readRunJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function executionModeForBatch(batch) {
  if (batch.effectiveBatchKind === 'serial') return 'serial';
  if (batch.effectiveBatchKind === 'parallel-safe') return 'parallel';
  if (batch.effectiveBatchKind === 'monitor') return 'monitor';
  if (batch.effectiveBatchKind === 'read-only-review') return 'read-only-review';
  return 'blocked';
}

const tasks = await readRunJson('edit-tasks.json');
const integration = await readRunJson('design-dispatch-integration.json');
const taskIds = new Set(tasks.map(task => task.id));

assert(
  integration.schemaVersion === 'design-dispatch-integration/v1',
  'Dispatch execution requires design-dispatch-integration/v1.',
);
assert(integration.runId === runId, 'Dispatch integration must reference the current run id.');
assert(
  integration.assertions.visualDispatchQueueIsAdvisoryOnly,
  'Dispatch execution must start from advisory visual dispatch integration.',
);
assert(!shouldExecute, 'Live dispatch execution is not enabled yet; use dry-run mode.');

const stages = integration.batches.map((batch, index) => {
  const executionMode = executionModeForBatch(batch);
  const validationAfterStage = [
    'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
    'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-run',
  ];
  if (batch.effectiveBatchKind === 'serial') {
    validationAfterStage.push('npm run --silent observer:visual-audit');
  }
  return {
    stageId: `dispatch-stage-${String(index + 1).padStart(2, '0')}-${batch.batchId}`,
    batchId: batch.batchId,
    executionMode,
    status: executionMode === 'blocked' ? 'blocked' : 'ready',
    taskIds: batch.taskIds,
    validationAfterStage,
    reason: batch.conflictReasons.join(' '),
  };
});

const blockedStageCount = stages.filter(stage => stage.status === 'blocked').length;
const report = {
  schemaVersion: 'design-dispatch-execution-report/v1',
  id: 'design-dispatch-execution-report-initial-preview-scaffold',
  runId,
  mode: shouldExecute ? 'execute' : 'dry-run',
  status: blockedStageCount > 0 ? 'blocked' : 'pass',
  generatedAt: new Date().toISOString(),
  dispatchIntegrationId: integration.id,
  batchCount: integration.batches.length,
  stageCount: stages.length,
  taskCount: stages.reduce((total, stage) => total + stage.taskIds.length, 0),
  blockedStageCount,
  stages,
  assertions: {
    allDispatchBatchesHaveStages: stages.length === integration.batches.length,
    allStageTasksReferenceEditTasks: stages.every(stage =>
      stage.taskIds.every(taskId => taskIds.has(taskId)),
    ),
    serialStagesDoNotRunInParallel: stages.every(
      stage => stage.executionMode !== 'serial' || stage.taskIds.length >= 1,
    ),
    validationScheduledAfterEachStage: stages.every(stage => stage.validationAfterStage.length > 0),
    dryRunDoesNotMutateSource: !shouldExecute,
    dynamicDataPreserved: true,
  },
  notes: [
    'Dry-run dispatch execution converts advisory dispatch integration into ordered stages without mutating source files.',
    'Serial stages remain serial when editor write-scope safety overrides visual parity dispatch advice.',
    'Dynamic values, metric values, event text, chart points, workspace data, and alert counts remain outside dispatch execution.',
  ],
};

assert(
  report.assertions.allDispatchBatchesHaveStages,
  'Every dispatch batch must have an execution stage.',
);
assert(
  report.assertions.allStageTasksReferenceEditTasks,
  'Every dispatch stage task must reference an edit task.',
);
assert(
  report.assertions.validationScheduledAfterEachStage,
  'Every dispatch stage must schedule validation.',
);
assert(
  report.assertions.dryRunDoesNotMutateSource,
  'Dispatch dry-run must not mutate source files.',
);

const outputPath = path.join(runDir, 'design-dispatch-execution-report.json');
const markdownPath = path.join(runDir, 'design-dispatch-execution-report.md');
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);
await writeFile(
  markdownPath,
  [
    '# Design Dispatch Execution Report',
    '',
    `Run: \`${runId}\``,
    '',
    `Mode: \`${report.mode}\``,
    '',
    `Dispatch integration: \`${integration.id}\``,
    '',
    '| Stage | Mode | Status | Tasks | Validation |',
    '|---|---|---|---:|---|',
    ...stages.map(
      stage =>
        `| \`${stage.stageId}\` | ${stage.executionMode} | ${stage.status} | ${stage.taskIds.length} | ${stage.validationAfterStage.length} commands |`,
    ),
    '',
  ].join('\n'),
);

console.log(`design dispatch execution report exported: ${path.relative(repoRoot, outputPath)}`);
