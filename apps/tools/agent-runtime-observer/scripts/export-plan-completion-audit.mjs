import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-09-module-priority-preview-scaffold';
const artifactRoot = 'resources/artifacts/design-editor';
const runDir = `${artifactRoot}/runs/${runId}`;
const planPath = 'resources/plan/design/frontend-design-loop-editor-development-plan.md';
const outputJsonPath = `${runDir}/plan-completion-audit.json`;
const outputMdPath = `${runDir}/plan-completion-audit.md`;

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

async function exists(relativePath) {
  try {
    await access(path.join(repoRoot, relativePath));
    return true;
  } catch {
    return false;
  }
}

function artifact(filename) {
  return `${runDir}/${filename}`;
}

function criterion(id, requirement, passed, evidence, reason, statusWhenFalse = 'pending') {
  return {
    id,
    requirement,
    status: passed ? 'achieved' : statusWhenFalse,
    evidence,
    reason,
  };
}

function renderMarkdown(report) {
  const rows = report.criteria
    .map(item => `| \`${item.id}\` | ${item.status} | ${item.requirement} | ${item.reason} |`)
    .join('\n');
  const remaining = report.remainingWork
    .map(item =>
      [
        `### ${item.id}`,
        '',
        `Owner: ${item.owner}`,
        '',
        item.summary,
        '',
        'Unblocks criteria:',
        ...item.unblocksCriteria.map(id => `- \`${id}\``),
        '',
        'Evidence to produce:',
        ...item.evidenceToProduce.map(evidence => `- \`${evidence}\``),
      ].join('\n'),
    )
    .join('\n\n');

  return `# Plan Completion Audit

## Summary

| Field | Value |
|---|---:|
| total criteria | ${report.summary.totalCriteria} |
| achieved | ${report.summary.achievedCount} |
| pending | ${report.summary.pendingCount} |
| blocked | ${report.summary.blockedCount} |

Status: \`${report.status}\`

## Criteria

| Id | Status | Requirement | Reason |
|---|---|---|---|
${rows}

## Remaining Work

${remaining || '- none'}

## Notes

${report.notes.map(note => `- ${note}`).join('\n')}
`;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const [
  manifest,
  nextAction,
  postApprovalPlan,
  visualLoopMigrationAudit,
  editableModel,
  designOverlaySmoke,
  previewPatches,
  requests,
  tasks,
  batches,
  dispatchIntegration,
  sourcePatchPlan,
  sourceApplyReport,
  sourceRevertReport,
  sourceApplyWorkReport,
  sourceApplyWorkRevertReport,
  visualAuditRun,
  scoreDeltaSummary,
  scoreDeltaComparison,
] = await Promise.all([
  readJson(artifact('run-manifest.json')),
  readJson(artifact('next-action-report.json')),
  readJson(artifact('post-approval-execution-plan.json')),
  readJson(artifact('visual-loop-migration-audit.json')),
  readJson(artifact('editable-design-model.json')),
  readJson(artifact('design-editor-overlay-smoke.json')),
  readJson(artifact('preview-patches.json')),
  readJson(artifact('edit-requests.json')),
  readJson(artifact('edit-tasks.json')),
  readJson(artifact('batches.json')),
  readJson(artifact('design-dispatch-integration.json')),
  readJson(artifact('source-patch-plan.json')),
  readJson(artifact('source-apply-report.json')),
  readJson(artifact('source-revert-report.json')),
  readJson(artifact('source-apply-work-report.json')),
  readJson(artifact('source-apply-work-revert-report.json')),
  readJson(artifact('visual-audit-run.json')),
  readJson(artifact('score-delta-summary.json')),
  readJson(artifact('score-delta-comparison.json')),
]);

const sourceLoopExists =
  (await exists('resources/plan/design/frontend-design-source-loop/design-source-loop.yaml')) &&
  (await exists('resources/plan/design/frontend-design-source-loop/active-contract-index.md')) &&
  (await exists('resources/plan/design/frontend-design-source-loop/migration-map.md'));
const destructiveWritesBlocked =
  manifest.sourceApproval.status === 'pending' &&
  manifest.sourceApplyGuardReport.status === 'pass' &&
  manifest.sourceApplyGuardReport.blockedAttempts === manifest.sourceApplyGuardReport.attempts &&
  sourceApplyWorkReport.assertions.noSourceWriteWithoutApproval &&
  sourceApplyWorkRevertReport.assertions.noSourceWriteWithoutApproval &&
  nextAction.assertions.destructiveWritesRemainBlocked &&
  postApprovalPlan.assertions.destructiveWritesCurrentlyBlocked;
const sourceWritesControlledByApproval =
  destructiveWritesBlocked ||
  (manifest.sourceApproval.status === 'approved' &&
    manifest.sourceApproval.approvedModes.includes('apply') &&
    sourceApplyWorkReport.mode === 'apply' &&
    sourceApplyWorkReport.destructiveWriteRequested &&
    sourceApplyWorkReport.destructiveWriteAllowed);
const dynamicDataPreserved =
  manifest.crossReference.previewReviewPreservesDynamicData &&
  manifest.crossReference.sourceApplyWorkPacketsPreserveDynamicData &&
  manifest.crossReference.sourceApplyWorkReportPreservesDynamicData &&
  postApprovalPlan.assertions.dynamicDataPreserved;
const hasSourceAppliedScoreMovement =
  scoreDeltaComparison.status !== 'no-source-apply' &&
  manifest.sourceApproval.status === 'approved';

const criteria = [
  criterion(
    'visual-loop-migration-map',
    '`visual-design-loop` has an active/reference/archive migration map.',
    visualLoopMigrationAudit.assertions.allFilesClassified &&
      visualLoopMigrationAudit.assertions.migrationMapRemainsSourceContract &&
      visualLoopMigrationAudit.summary.active > 0 &&
      visualLoopMigrationAudit.summary.reference > 0 &&
      visualLoopMigrationAudit.summary.archive > 0,
    [
      artifact('visual-loop-migration-audit.json'),
      'resources/plan/design/frontend-design-source-loop/migration-map.md',
    ],
    `${visualLoopMigrationAudit.summary.active} active, ${visualLoopMigrationAudit.summary.reference} reference, ${visualLoopMigrationAudit.summary.archive} archive files are classified.`,
  ),
  criterion(
    'compressed-design-source-loop',
    'A compressed design source loop exists under `resources/plan/design/`.',
    sourceLoopExists,
    ['resources/plan/design/frontend-design-source-loop/'],
    sourceLoopExists
      ? 'Source loop profile, active contract index, and migration map exist.'
      : 'Source loop scaffold is incomplete.',
  ),
  criterion(
    'six-editable-nodes',
    '`agent-runtime-observer` exposes at least six pilot components as editable design nodes.',
    editableModel.nodes.length >= 6 && manifest.counts.editableModelNodes >= 6,
    [artifact('editable-design-model.json'), artifact('run-manifest.json')],
    `${editableModel.nodes.length} editable nodes are exported.`,
  ),
  criterion(
    'live-selected-component-inspection',
    'The editor can inspect a selected component on the live rendered page.',
    designOverlaySmoke.status === 'pass' && manifest.counts.designOverlaySmokeReports >= 1,
    [artifact('design-editor-overlay-smoke.json')],
    `Overlay smoke status is ${designOverlaySmoke.status}.`,
  ),
  criterion(
    'preview-without-source-change',
    'The editor can preview at least one layout/density/token edit without source changes.',
    previewPatches.length > 0 && manifest.crossReference.previewReviewKeepsSourceApplyGated,
    [artifact('preview-patches.json'), artifact('preview-review-report.json')],
    `${previewPatches.length} reversible preview patches are exported while source apply remains gated.`,
  ),
  criterion(
    'queue-and-decomposition',
    'Design edit requests can enter a queue and decompose into tasks.',
    requests.length > 0 && tasks.length > 0 && manifest.crossReference.allTasksReferenceRequests,
    [artifact('edit-requests.json'), artifact('edit-tasks.json')],
    `${requests.length} request produced ${tasks.length} tasks.`,
  ),
  criterion(
    'selected-overlay-target-group-queue',
    'Selected repeated overlay targets can enter the queue as grouped requests with property ids, overlay ids, and selectors preserved.',
    manifest.counts.liveQueueTargetGroupRequests > 0 &&
      manifest.counts.liveQueueTargetGroupTasks > 0 &&
      manifest.crossReference.liveQueuePersistenceHasTargetGroupRequest,
    [artifact('live-queue-snapshot.json')],
    `${manifest.counts.liveQueueTargetGroupRequests} target-group request and ${manifest.counts.liveQueueTargetGroupTasks} target-group task are captured.`,
  ),
  criterion(
    'batch-planner-classification',
    'The batch planner can classify serial versus parallel work.',
    batches.length > 0 && manifest.crossReference.allBatchTasksReferenceTasks,
    [artifact('batches.json')],
    `${batches.length} batch is exported with task cross-references.`,
  ),
  criterion(
    'visual-parity-dispatch-ingestion',
    'Visual parity dispatch queue advice can be ingested as advisory evidence and reconciled with editor write-scope safety.',
    dispatchIntegration.assertions.allEditableTasksMatchDispatchItems &&
      dispatchIntegration.assertions.sharedWriteScopeOverridesParallelDispatch &&
      dispatchIntegration.assertions.visualDispatchQueueIsAdvisoryOnly,
    [
      artifact('design-dispatch-integration.json'),
      artifact('design-dispatch-execution-report.json'),
    ],
    'Dispatch advice is advisory and shared write scope forces safe serial execution.',
  ),
  criterion(
    'accepted-preview-to-source-plan',
    'Accepted preview edits can produce a source patch plan, dry-run source apply report, dry-run source revert report, and pending-approval source guard report.',
    sourcePatchPlan.status === 'planned' &&
      sourceApplyReport.status === 'pass' &&
      sourceRevertReport.status === 'pass' &&
      manifest.sourceApplyGuardReport.status === 'pass',
    [
      artifact('source-patch-plan.json'),
      artifact('source-apply-report.json'),
      artifact('source-revert-report.json'),
      artifact('source-apply-guard-report.json'),
    ],
    `${manifest.counts.sourcePatchOperations} source operations are planned and guarded.`,
  ),
  criterion(
    'queue-promoted-source-work-dry-runs',
    'Queue-promoted source work packets can produce packet-level dry-run apply and revert reports before coordinator-approved destructive writes.',
    sourceApplyWorkReport.assertions.allPacketsReferenceWorkPacketBundle &&
      sourceApplyWorkReport.assertions.selectedTargetGroupPacketCovered &&
      sourceApplyWorkRevertReport.assertions.allPacketsReferenceWorkPacketBundle &&
      (sourceApplyWorkReport.status === 'blocked-pending-approval' ||
        (sourceApplyWorkReport.mode === 'apply' && sourceApplyWorkReport.status === 'pass')) &&
      (sourceApplyWorkRevertReport.status === 'blocked-pending-approval' ||
        sourceApplyWorkRevertReport.mode === 'revert-dry-run'),
    [
      artifact('source-apply-work-packets.json'),
      artifact('source-apply-work-report.json'),
      artifact('source-apply-work-revert-report.json'),
    ],
    `${manifest.counts.sourceApplyWorkPackets} source work packets are covered by apply/revert dry-run reports.`,
  ),
  criterion(
    'destructive-source-write-gate',
    'Destructive source apply and revert are blocked unless the coordinator approval artifact allows the requested mode.',
    sourceWritesControlledByApproval,
    [
      artifact('source-apply-approval.json'),
      artifact('source-apply-guard-report.json'),
      artifact('post-approval-execution-plan.json'),
    ],
    `Source approval is ${manifest.sourceApproval.status}; destructive writes are controlled by approved modes.`,
  ),
  criterion(
    'visual-audit-recorded',
    'Visual audit execution or read-only audit artifact intake can be recorded in `visual-audit-run.json`.',
    visualAuditRun.status === 'pass' && manifest.crossReference.visualAuditReferencesScorecard,
    [artifact('visual-audit-run.json')],
    `Visual audit mode is ${visualAuditRun.mode || manifest.visualAuditRun.mode}; status is ${visualAuditRun.status}.`,
  ),
  criterion(
    'score-delta-summary-exported',
    'Visual parity scorecard data can be exported into a machine-readable score delta summary.',
    scoreDeltaSummary.schemaVersion === 'score-delta-summary/v1' &&
      manifest.crossReference.scoreDeltaReferencesVisualAuditScorecard,
    [artifact('score-delta-summary.json'), artifact('score-delta.md')],
    `${manifest.counts.scoreDeltaComponents} editable components are included in score delta summary.`,
  ),
  criterion(
    'score-delta-comparison-exported',
    'Baseline-to-current score movement can be exported into `score-delta-comparison.json`.',
    scoreDeltaComparison.schemaVersion === 'score-delta-comparison/v1' &&
      manifest.crossReference.scoreDeltaComparisonReferencesBaseline &&
      manifest.crossReference.scoreDeltaComparisonReferencesSummary,
    [artifact('score-delta-baseline.json'), artifact('score-delta-comparison.json')],
    `Score delta comparison status is ${scoreDeltaComparison.status}.`,
  ),
  criterion(
    'post-apply-visual-validation',
    'Visual parity validation can run after source apply and show score movement.',
    hasSourceAppliedScoreMovement,
    [
      artifact('post-approval-execution-plan.json'),
      artifact('next-action-report.json'),
      artifact('score-delta-comparison.json'),
    ],
    hasSourceAppliedScoreMovement
      ? 'Approved source apply has produced score movement evidence.'
      : 'Source apply has not been approved/applied yet, so post-apply score movement remains pending.',
  ),
];

const achievedCount = criteria.filter(item => item.status === 'achieved').length;
const pendingCount = criteria.filter(item => item.status === 'pending').length;
const blockedCount = criteria.filter(item => item.status === 'blocked').length;
const remainingWork =
  pendingCount > 0
    ? [
        {
          id: 'manual-approval-and-source-apply',
          summary:
            'Select a coordinator approval decision, apply approval metadata if approved, run bounded source apply, then refresh visual audit and score delta comparison.',
          owner: 'coordinator + design editor tool + visual parity remediation loop',
          unblocksCriteria: criteria
            .filter(item => item.status !== 'achieved')
            .map(item => item.id),
          evidenceToProduce: [
            artifact('source-apply-approval.json'),
            artifact('source-apply-work-report.json'),
            artifact('visual-audit-run.json'),
            artifact('score-delta-summary.json'),
            artifact('score-delta-comparison.json'),
            artifact('validation-result.json'),
          ],
        },
      ]
    : [];

const report = {
  schemaVersion: 'plan-completion-audit/v1',
  id: `plan-completion-audit-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  planPath,
  status: blockedCount > 0 ? 'blocked' : pendingCount > 0 ? 'partial' : 'complete',
  summary: {
    totalCriteria: criteria.length,
    achievedCount,
    pendingCount,
    blockedCount,
  },
  criteria,
  remainingWork,
  assertions: {
    allCriteriaMapped: criteria.length === 16,
    completionNotClaimedWhilePending: pendingCount === 0 || achievedCount < criteria.length,
    sourceWritesRemainApprovalGated: sourceWritesControlledByApproval,
    dynamicDataPreserved,
    auditDoesNotWriteSource: true,
  },
  notes: [
    'This audit maps the Completion Criteria section of frontend-design-loop-editor-development-plan.md to current run evidence.',
    'It intentionally does not mutate approval metadata or source files.',
    'The final post-apply validation criterion remains pending until coordinator-approved source apply produces score movement evidence.',
  ],
};

assert(
  report.assertions.allCriteriaMapped,
  'Completion audit must map every known completion criterion.',
);
assert(
  report.assertions.completionNotClaimedWhilePending,
  'Completion audit must not claim completion while criteria remain pending.',
);
assert(
  report.assertions.sourceWritesRemainApprovalGated,
  'Completion audit must preserve source write approval gate.',
);
assert(report.assertions.dynamicDataPreserved, 'Completion audit must preserve dynamic data.');
assert(report.assertions.auditDoesNotWriteSource, 'Completion audit must not write source.');

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));

console.log(`plan completion audit exported: ${outputJsonPath}`);
