import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

async function exists(relativePath) {
  try {
    await access(path.join(repoRoot, relativePath));
    return true;
  } catch {
    return false;
  }
}

function evidence(id, status, artifact, summary) {
  return { id, status, artifact, summary };
}

const [
  sourcePlan,
  approval,
  applyReport,
  revertReport,
  guardReport,
  sourceApplyWorkPackets,
  sourceApplyWorkReport,
  sourceApplyWorkRevertReport,
  dispatchExecutionReport,
  visualAuditRun,
  scoreDeltaSummary,
  scoreDeltaComparison,
] = await Promise.all([
  readJson('source-patch-plan.json'),
  readJson('source-apply-approval.json'),
  readJson('source-apply-report.json'),
  readJson('source-revert-report.json'),
  readJson('source-apply-guard-report.json'),
  readJson('source-apply-work-packets.json'),
  readJson('source-apply-work-report.json'),
  readJson('source-apply-work-revert-report.json'),
  readJson('design-dispatch-execution-report.json'),
  readJson('visual-audit-run.json'),
  readJson('score-delta-summary.json'),
  readJson('score-delta-comparison.json'),
]);

assert(
  sourcePlan.schemaVersion === 'source-patch-plan/v1',
  'source-patch-plan.json must use source-patch-plan/v1.',
);
assert(
  approval.schemaVersion === 'source-apply-approval/v1',
  'source-apply-approval.json must use source-apply-approval/v1.',
);
assert(
  applyReport.schemaVersion === 'source-apply-report/v1',
  'source-apply-report.json must use source-apply-report/v1.',
);
assert(
  revertReport.schemaVersion === 'source-apply-report/v1',
  'source-revert-report.json must use source-apply-report/v1.',
);
assert(
  guardReport.schemaVersion === 'source-apply-guard-report/v1',
  'source-apply-guard-report.json must use source-apply-guard-report/v1.',
);
assert(
  sourceApplyWorkPackets.schemaVersion === 'source-apply-work-packets/v1',
  'source-apply-work-packets.json must use source-apply-work-packets/v1.',
);
assert(
  sourceApplyWorkReport.schemaVersion === 'source-apply-work-report/v1',
  'source-apply-work-report.json must use source-apply-work-report/v1.',
);
assert(
  sourceApplyWorkRevertReport.schemaVersion === 'source-apply-work-report/v1',
  'source-apply-work-revert-report.json must use source-apply-work-report/v1.',
);
assert(
  dispatchExecutionReport.schemaVersion === 'design-dispatch-execution-report/v1',
  'design-dispatch-execution-report.json must use design-dispatch-execution-report/v1.',
);
assert(
  visualAuditRun.schemaVersion === 'visual-audit-run/v1',
  'visual-audit-run.json must use visual-audit-run/v1.',
);
assert(
  scoreDeltaSummary.schemaVersion === 'score-delta-summary/v1',
  'score-delta-summary.json must use score-delta-summary/v1.',
);
assert(
  scoreDeltaComparison.schemaVersion === 'score-delta-comparison/v1',
  'score-delta-comparison.json must use score-delta-comparison/v1.',
);

const reviewArtifactResults = await Promise.all(
  approval.reviewArtifacts.map(async artifact => ({
    artifact,
    exists: await exists(artifact),
  })),
);

const reviewArtifactsExist = reviewArtifactResults.every(result => result.exists);
const approvalReferencesSourcePatchPlan =
  approval.sourcePatchPlanId === sourcePlan.id && approval.runId === runId;
const applyEvidencePassed =
  applyReport.sourcePatchPlanId === sourcePlan.id &&
  applyReport.status === 'pass' &&
  (applyReport.mode === 'dry-run' ||
    (approval.status === 'approved' && applyReport.mode === 'apply'));
const dryRunRevertPassed =
  revertReport.sourcePatchPlanId === sourcePlan.id &&
  revertReport.mode === 'revert-dry-run' &&
  revertReport.status === 'pass';
const approvalGuardBlocksPendingWrites =
  approval.status !== 'approved' &&
  guardReport.status === 'pass' &&
  guardReport.attempts.every(attempt => attempt.blocked && attempt.matchedApprovalGuard);
const sourceApplyWorkPreservesDynamicData =
  sourceApplyWorkPackets.assertions.allPacketsPreserveDynamicData &&
  sourceApplyWorkReport.assertions.dynamicDataPreserved &&
  sourceApplyWorkRevertReport.assertions.dynamicDataPreserved;
const dispatchExecutionIsDryRun =
  dispatchExecutionReport.mode === 'dry-run' &&
  dispatchExecutionReport.status === 'pass' &&
  dispatchExecutionReport.assertions.dryRunDoesNotMutateSource;
const visualAuditPassed = visualAuditRun.status === 'pass' && visualAuditRun.failedCheckCount === 0;
const scoreDeltaStateConsistent =
  approval.status === 'approved'
    ? scoreDeltaSummary.status === 'source-applied' &&
      scoreDeltaComparison.status !== 'no-source-apply'
    : scoreDeltaSummary.status === 'no-source-apply' &&
      scoreDeltaComparison.status === 'no-source-apply';
const destructiveApplyAllowed =
  approval.status === 'approved' && approval.approvedModes.includes('apply');
const destructiveRevertAllowed =
  approval.status === 'approved' && approval.approvedModes.includes('revert');
const destructiveWritesRemainGated =
  destructiveApplyAllowed || destructiveRevertAllowed
    ? approval.status === 'approved'
    : approval.status !== 'approved' && sourceApplyWorkReport.destructiveWriteAllowed === false;

const requiredEvidence = [
  evidence(
    'approval-references-source-patch-plan',
    approvalReferencesSourcePatchPlan ? 'pass' : 'fail',
    'source-apply-approval.json',
    'Approval packet must reference the current run and exported source patch plan.',
  ),
  evidence(
    'review-artifacts-exist',
    reviewArtifactsExist ? 'pass' : 'missing',
    'source-apply-approval.json',
    'Every approval review artifact path must exist before coordinator review.',
  ),
  evidence(
    'apply-evidence-passed',
    applyEvidencePassed ? 'pass' : 'fail',
    'source-apply-report.json',
    'Source apply evidence must pass: dry-run before approval, destructive apply after approval.',
  ),
  evidence(
    'dry-run-revert-passed',
    dryRunRevertPassed ? 'pass' : 'fail',
    'source-revert-report.json',
    'Source revert dry-run must pass before destructive revert can be reviewed.',
  ),
  evidence(
    'approval-guard-blocks-pending-writes',
    approvalGuardBlocksPendingWrites ? 'pass' : approval.status === 'approved' ? 'blocked' : 'fail',
    'source-apply-guard-report.json',
    'Pending approval must block destructive apply and revert command shapes.',
  ),
  evidence(
    'source-apply-work-preserves-dynamic-data',
    sourceApplyWorkPreservesDynamicData ? 'pass' : 'fail',
    'source-apply-work-report.json',
    'Queue-promoted source work must preserve dynamic runtime data.',
  ),
  evidence(
    'dispatch-execution-is-dry-run',
    dispatchExecutionIsDryRun ? 'pass' : 'fail',
    'design-dispatch-execution-report.json',
    'Dispatch execution must remain non-mutating until approved source apply is explicitly enabled.',
  ),
  evidence(
    'visual-audit-passed',
    visualAuditPassed ? 'pass' : 'fail',
    'visual-audit-run.json',
    'Visual audit evidence must pass for the current run.',
  ),
  evidence(
    'score-delta-state-consistent-with-approval',
    scoreDeltaStateConsistent ? 'pass' : 'fail',
    'score-delta-comparison.json',
    'Score delta must avoid source-applied claims while pending and report source-applied movement after approval/apply.',
  ),
  evidence(
    'destructive-writes-remain-gated',
    destructiveWritesRemainGated ? 'pass' : 'fail',
    'source-apply-approval.json',
    'Destructive apply/revert must stay gated by approval status and approved modes.',
  ),
];

const missingEvidence = [
  ...reviewArtifactResults.filter(result => !result.exists).map(result => result.artifact),
  ...requiredEvidence.filter(item => item.status === 'missing').map(item => item.id),
];
const passedEvidenceCount = requiredEvidence.filter(item => item.status === 'pass').length;
const blockedEvidenceCount = requiredEvidence.filter(item => item.status === 'blocked').length;
const failedEvidenceCount = requiredEvidence.filter(
  item => item.status === 'fail' || item.status === 'missing',
).length;
const readyForCoordinatorReview = failedEvidenceCount === 0 && missingEvidence.length === 0;

function recommendation() {
  if (destructiveApplyAllowed) return 'approved-apply-available';
  if (destructiveRevertAllowed) return 'approved-revert-available';
  if (approval.status === 'rejected' || approval.status === 'blocked')
    return 'blocked-by-current-approval-state';
  if (readyForCoordinatorReview) return 'ready-for-coordinator-review';
  return 'keep-pending-until-evidence-passes';
}

const report = {
  schemaVersion: 'source-approval-readiness-report/v1',
  id: 'source-approval-readiness-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  sourceApprovalId: approval.id,
  sourcePatchPlanId: sourcePlan.id,
  approvalStatus: approval.status,
  approvedModes: approval.approvedModes,
  readyForCoordinatorReview,
  destructiveApplyAllowed,
  destructiveRevertAllowed,
  requiredEvidence,
  missingEvidence,
  passedEvidenceCount,
  blockedEvidenceCount,
  failedEvidenceCount,
  assertions: {
    approvalReferencesSourcePatchPlan,
    reviewArtifactsExist,
    dryRunApplyPassed: applyEvidencePassed,
    dryRunRevertPassed,
    approvalGuardBlocksPendingWrites,
    sourceApplyWorkPreservesDynamicData,
    dispatchExecutionIsDryRun,
    visualAuditPassed,
    scoreDeltaDoesNotClaimSourceApply: scoreDeltaStateConsistent,
    destructiveWritesRemainGated,
  },
  recommendation: recommendation(),
  notes: [
    'This report supports coordinator review; it does not approve source writes by itself.',
    'Approval remains controlled by source-apply-approval.json and explicit destructive command flags.',
    'Dynamic module values, metric values, event text, chart points, workspace data, and alert counts are excluded from approval readiness.',
  ],
};

assert(
  report.assertions.approvalReferencesSourcePatchPlan,
  'Approval readiness must reference the source patch plan.',
);
assert(
  report.assertions.destructiveWritesRemainGated,
  'Approval readiness must prove destructive writes remain gated.',
);

const outputPath = path.join(runDir, 'source-approval-readiness-report.json');
const markdownPath = path.join(runDir, 'source-approval-readiness-report.md');

await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);

const markdown = [
  '# Source Approval Readiness Report',
  '',
  `Run: \`${report.runId}\``,
  `Approval: \`${report.sourceApprovalId}\` (${report.approvalStatus})`,
  `Recommendation: \`${report.recommendation}\``,
  `Ready for coordinator review: ${report.readyForCoordinatorReview ? 'yes' : 'no'}`,
  `Destructive apply allowed: ${report.destructiveApplyAllowed ? 'yes' : 'no'}`,
  `Destructive revert allowed: ${report.destructiveRevertAllowed ? 'yes' : 'no'}`,
  '',
  '## Evidence',
  '',
  '| Evidence | Status | Artifact |',
  '|---|---|---|',
  ...report.requiredEvidence.map(
    item => `| \`${item.id}\` | ${item.status} | \`${item.artifact}\` |`,
  ),
  '',
  '## Notes',
  '',
  ...report.notes.map(note => `- ${note}`),
  '',
].join('\n');

await writeFile(markdownPath, markdown);

console.log(`source approval readiness report exported: ${path.relative(repoRoot, outputPath)}`);
