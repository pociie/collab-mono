import { access, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const artifactRoot = 'resources/artifacts/design-editor';
const runsRoot = path.join(repoRoot, artifactRoot, 'runs');
const activeRunId = process.argv[2] || '2026-07-09-module-priority-preview-scaffold';
const outputPath = path.join(repoRoot, artifactRoot, 'run-index.json');

const artifactNames = {
  manifest: 'run-manifest.json',
  refreshReport: 'refresh-report.json',
  nextActionReport: 'next-action-report.json',
  postApprovalExecutionPlan: 'post-approval-execution-plan.json',
  planCompletionAudit: 'plan-completion-audit.json',
  completionReport: 'completion-report.md',
  editableModel: 'editable-design-model.json',
  previewReview: 'preview-review-report.json',
  sourcePatchPlan: 'source-patch-plan.json',
  sourceApproval: 'source-apply-approval.json',
  sourceApprovalReadiness: 'source-approval-readiness-report.json',
  sourceApprovalDecision: 'source-approval-decision-packet.json',
  sourceApprovalProposal: 'source-approval-update-proposal.json',
  sourceApprovalProposalApply: 'source-approval-update-apply-report.json',
  sourceApplyWorkPackets: 'source-apply-work-packets.json',
  responsibilityExtensionReport: 'responsibility-extension-report.json',
  lifecycleSupportReport: 'lifecycle-support-report.json',
  schemaValidationReport: 'schema-validation-report.json',
  validationResult: 'validation-result.json',
  visualAuditRun: 'visual-audit-run.json',
  scoreDeltaComparison: 'score-delta-comparison.json',
  liveQueueSnapshot: 'live-queue-snapshot.json',
  livePreviewReviewSnapshot: 'live-preview-review-snapshot.json',
};

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

function artifactPath(runId, filename) {
  return `${artifactRoot}/runs/${runId}/${filename}`;
}

async function getArtifactHealth(runId) {
  const manifestPath = path.join(repoRoot, artifactPath(runId, artifactNames.manifest));
  const manifestStat = await stat(manifestPath);
  const missingArtifacts = [];
  const manifestInputArtifactsNewerThanManifest = [];
  let checkedArtifacts = 0;

  for (const [id, filename] of Object.entries(artifactNames)) {
    const relativePath = artifactPath(runId, filename);
    const absolutePath = path.join(repoRoot, relativePath);
    if (!(await exists(absolutePath))) {
      missingArtifacts.push(relativePath);
      continue;
    }

    checkedArtifacts += 1;
    if (
      id === 'manifest' ||
      id === 'refreshReport' ||
      id === 'nextActionReport' ||
      id === 'postApprovalExecutionPlan' ||
      id === 'planCompletionAudit' ||
      id === 'completionReport' ||
      id === 'schemaValidationReport'
    ) {
      continue;
    }

    const artifactStat = await stat(absolutePath);
    if (artifactStat.mtimeMs > manifestStat.mtimeMs + 1000) {
      manifestInputArtifactsNewerThanManifest.push(relativePath);
    }
  }

  return {
    checkedArtifacts,
    missingArtifacts,
    manifestInputArtifactsNewerThanManifest,
    stale: manifestInputArtifactsNewerThanManifest.length > 0,
  };
}

async function summarizeRun(runId, manifest) {
  const runDir = `${artifactRoot}/runs/${runId}`;
  const artifactHealth = await getArtifactHealth(runId);
  const sourceApprovalStatus = manifest.sourceApproval.status;
  const approvalReadinessStatus = manifest.sourceApprovalReadinessReport.readyForCoordinatorReview
    ? 'ready-for-review'
    : 'not-ready';
  const previewReviewStatus =
    manifest.previewReviewReport.pendingCount === 0 &&
    manifest.previewReviewReport.rejectedCount === 0
      ? 'accepted'
      : 'needs-review';
  const sourceApplyGateStatus =
    manifest.sourceApplyGuardReport.blockedAttempts === manifest.sourceApplyGuardReport.attempts
      ? 'blocked-by-approval'
      : 'not-blocked';
  const sourceApplyWorkStatus =
    manifest.sourceApplyWorkPackets.blockedPendingApprovalCount ===
    manifest.sourceApplyWorkPackets.packetCount
      ? 'blocked-by-approval'
      : 'partially-unblocked';
  const scoreComparisonStatus = manifest.scoreDeltaComparison.status;

  return {
    runId,
    runDir,
    generatedAt: manifest.generatedAt,
    status:
      sourceApprovalStatus === 'pending'
        ? 'reviewable-pending-source-approval'
        : 'reviewable-source-approval-updated',
    app: 'apps/tools/agent-runtime-observer/',
    pilot: 'resources/plan/design/pilots/agent-runtime-observer/',
    counts: {
      requests: manifest.counts.requests,
      tasks: manifest.counts.tasks,
      batches: manifest.counts.batches,
      editableNodes: manifest.counts.editableModelNodes,
      previewPatches: manifest.counts.previewPatches,
      previewReviewAccepted: manifest.counts.previewReviewAccepted,
      livePreviewReviewSnapshots: manifest.counts.livePreviewReviewSnapshots,
      sourcePatchOperations: manifest.counts.sourcePatchOperations,
      responsibilityExtensionRecords: manifest.counts.responsibilityExtensionRecords,
      lifecycleSupportedNodes: manifest.counts.lifecycleSupportedNodes,
      validationChecks: manifest.counts.validationChecks,
    },
    gates: {
      validation: manifest.statuses.validation,
      previewReview: previewReviewStatus,
      sourceApproval: sourceApprovalStatus,
      approvalReadiness: approvalReadinessStatus,
      sourceApplyGuard: sourceApplyGateStatus,
      sourceApplyWork: sourceApplyWorkStatus,
      visualAudit: manifest.visualAuditRun.status,
      scoreDeltaComparison: scoreComparisonStatus,
    },
    artifacts: Object.fromEntries(
      Object.entries(artifactNames).map(([id, filename]) => [id, artifactPath(runId, filename)]),
    ),
    artifactHealth,
    categories: [
      {
        id: 'source-contracts',
        status: manifest.crossReference.componentContractPromotionAuditMatchesEditableNodes
          ? 'pass'
          : 'needs-review',
        summary: `${manifest.counts.componentContractMatchedCount}/${manifest.counts.componentContractCount} promoted component contracts match editable nodes.`,
        evidence: [
          artifactPath(runId, 'editable-design-model.json'),
          artifactPath(runId, 'component-contract-promotion-audit.json'),
        ],
      },
      {
        id: 'queue-and-batch',
        status: manifest.crossReference.liveQueueTasksReferenceRequests ? 'pass' : 'needs-review',
        summary: `${manifest.counts.liveQueueRequests} browser queue requests became ${manifest.counts.liveQueueTasks} live tasks and ${manifest.counts.liveQueueBatches} batch.`,
        evidence: [
          artifactPath(runId, 'live-queue-snapshot.json'),
          artifactPath(runId, 'edit-tasks.json'),
          artifactPath(runId, 'batches.json'),
        ],
      },
      {
        id: 'preview-to-source-plan',
        status:
          manifest.crossReference.previewReviewAcceptedPreviewsMatchSourcePlan &&
          manifest.crossReference.allSourcePlanOperationTargetsAreWriteScopes
            ? 'pass'
            : 'needs-review',
        summary: `${manifest.counts.previewReviewAccepted}/${manifest.counts.previewPatches} preview patches are accepted and map to ${manifest.counts.sourcePatchOperations} bounded source operations.`,
        evidence: [
          artifactPath(runId, 'preview-patches.json'),
          artifactPath(runId, 'preview-review-report.json'),
          artifactPath(runId, 'preview-review.md'),
          artifactPath(runId, 'source-patch-plan.json'),
        ],
      },
      {
        id: 'live-preview-review',
        status: manifest.crossReference.livePreviewReviewSnapshotCapturesTransitions
          ? 'pass'
          : 'needs-review',
        summary: `Browser smoke captured preview review transitions; final state has ${manifest.counts.livePreviewReviewAccepted} accepted and ${manifest.counts.livePreviewReviewRejected} rejected preview.`,
        evidence: [
          artifactPath(runId, 'live-preview-review-snapshot.json'),
          artifactPath(runId, 'design-editor-overlay-smoke.json'),
        ],
      },
      {
        id: 'source-approval',
        status: manifest.sourceApproval.status,
        summary: `Coordinator approval is ${manifest.sourceApproval.status}; destructive apply/revert remain gated.`,
        evidence: [
          artifactPath(runId, 'next-action-report.json'),
          artifactPath(runId, 'source-apply-approval.json'),
          artifactPath(runId, 'source-approval-readiness-report.json'),
          artifactPath(runId, 'source-approval-decision-packet.json'),
          artifactPath(runId, 'source-approval-update-proposal.json'),
          artifactPath(runId, 'source-approval-update-apply-report.json'),
        ],
      },
      {
        id: 'responsibility-governance',
        status: manifest.crossReference.responsibilityExtensionClassifiesAllRecords
          ? 'pass'
          : 'needs-review',
        summary: `${manifest.counts.responsibilityExtensionRecords} responsibility extension records are classified and assigned to loop owners.`,
        evidence: [
          artifactPath(runId, 'responsibility-extension-report.json'),
          artifactPath(runId, 'responsibility-extension-log.md'),
        ],
      },
      {
        id: 'lifecycle-support',
        status: manifest.crossReference.lifecycleSupportCoversEditableNodes
          ? 'pass'
          : 'needs-review',
        summary: `${manifest.counts.lifecycleSupportedNodes}/${manifest.counts.editableModelNodes} editable nodes satisfy the declared lifecycle support states.`,
        evidence: [
          artifactPath(runId, 'lifecycle-support-report.json'),
          artifactPath(runId, 'lifecycle-support-report.md'),
        ],
      },
      {
        id: 'validation',
        status: manifest.statuses.validation,
        summary: `${manifest.counts.validationChecks} validation checks are recorded for this run, with schema validation covering generated JSON artifacts.`,
        evidence: [
          artifactPath(runId, 'validation-result.json'),
          artifactPath(runId, 'schema-validation-report.json'),
          artifactPath(runId, 'visual-audit-run.json'),
          artifactPath(runId, 'score-delta-comparison.json'),
        ],
      },
    ],
    nextActions: [
      'Read preview-review-report.json before interpreting accepted preview state or source patch candidates.',
      'Review source-approval-readiness-report.json before changing source-apply-approval.json.',
      'Use source-approval-decision-packet.json and source-approval-update-proposal.json for any approval update.',
      'Use post-approval-execution-plan.json to execute approval, bounded source apply, and post-apply validation in order.',
      'Read plan-completion-audit.json to see which Completion Criteria remain pending.',
      'Keep source-approval-update-apply-report.json in dry-run mode until explicit coordinator approval is selected.',
      'After approved source apply, refresh visual audit and score delta comparison.',
    ],
  };
}

function buildRunComparisonPolicy(runs, activeRunId) {
  const activeRun = runs.find(run => run.runId === activeRunId);
  const compatibleRuns = runs.filter(
    run => run.runId !== activeRunId && run.app === activeRun.app && run.pilot === activeRun.pilot,
  );
  const comparableRuns = compatibleRuns.filter(
    run =>
      run.gates.validation === 'pass' &&
      !run.artifactHealth.stale &&
      run.artifactHealth.missingArtifacts.length === 0,
  );
  const selectedComparisonRun =
    comparableRuns.toSorted((left, right) =>
      right.generatedAt.localeCompare(left.generatedAt),
    )[0] || null;
  const blockers = [];

  if (compatibleRuns.length === 0) {
    blockers.push({
      id: 'no-other-compatible-run',
      summary:
        'No other run exists for the same app and pilot, so only active-run health can be reported.',
    });
  }

  for (const run of compatibleRuns) {
    if (run.gates.validation !== 'pass') {
      blockers.push({
        id: 'candidate-validation-not-pass',
        runId: run.runId,
        summary: `Run ${run.runId} has validation gate ${run.gates.validation}.`,
      });
    }
    if (run.artifactHealth.stale) {
      blockers.push({
        id: 'candidate-manifest-stale',
        runId: run.runId,
        summary: `Run ${run.runId} has inputs newer than its run manifest.`,
      });
    }
    if (run.artifactHealth.missingArtifacts.length > 0) {
      blockers.push({
        id: 'candidate-missing-artifacts',
        runId: run.runId,
        summary: `Run ${run.runId} is missing ${run.artifactHealth.missingArtifacts.length} indexed artifacts.`,
      });
    }
  }

  return {
    strategy: 'active-run-to-latest-compatible-reviewed-run',
    status: selectedComparisonRun ? 'ready' : 'insufficient-runs',
    baselineRunId: activeRunId,
    selectedComparisonRunId: selectedComparisonRun?.runId || null,
    candidateRunIds: compatibleRuns.map(run => run.runId),
    comparableRunIds: comparableRuns.map(run => run.runId),
    requirements: [
      'same app path',
      'same pilot path',
      'validation gate pass',
      'no missing indexed artifacts',
      'run manifest fresh relative to indexed inputs',
    ],
    blockers,
  };
}

const runIds = (await readdir(runsRoot, { withFileTypes: true }))
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
  .sort();

const runs = [];
for (const runId of runIds) {
  const manifestPath = path.join(runsRoot, runId, 'run-manifest.json');
  if (!(await exists(manifestPath))) {
    continue;
  }
  const manifest = await readJson(manifestPath);
  runs.push(await summarizeRun(runId, manifest));
}

const activeRun = runs.find(run => run.runId === activeRunId);
if (!activeRun) {
  throw new Error(
    `Active design editor run not found or missing run-manifest.json: ${activeRunId}`,
  );
}

const completionReportPath = path.join(
  repoRoot,
  artifactNames.completionReport ? artifactPath(activeRunId, artifactNames.completionReport) : '',
);
const runComparisonPolicy = buildRunComparisonPolicy(runs, activeRunId);
const index = {
  schemaVersion: 'design-editor-run-index/v1',
  generatedAt: new Date().toISOString(),
  artifactRoot,
  activeRunId,
  activeRunManifest: artifactPath(activeRunId, 'run-manifest.json'),
  runComparisonPolicy,
  planReferences: [
    {
      id: 'frontend-design-loop-editor-development-plan',
      path: 'resources/plan/design/frontend-design-loop-editor-development-plan.md',
      role: 'primary design editor loop plan',
    },
    {
      id: 'design-loop-responsibility-extension-reference',
      path: 'resources/plan/design/design-loop-responsibility-extension-reference.md',
      role: 'capability gap and loop responsibility decision reference',
    },
    {
      id: 'design-planning-index',
      path: 'resources/plan/design/README.md',
      role: 'source-managed document and artifact navigation index',
    },
    {
      id: 'pilot-agent-runtime-observer',
      path: 'resources/plan/design/pilots/agent-runtime-observer/README.md',
      role: 'pilot app scope, component priority, and exit criteria',
    },
  ],
  runs,
  assertions: {
    activeRunManifestExists: await exists(
      path.join(repoRoot, artifactPath(activeRunId, 'run-manifest.json')),
    ),
    activeRunValidationPasses: activeRun.gates.validation === 'pass',
    activeRunHasCompletionReport: await exists(completionReportPath),
    activeRunHasNoMissingArtifacts: activeRun.artifactHealth.missingArtifacts.length === 0,
    activeRunManifestFresh: !activeRun.artifactHealth.stale,
    activeRunComparisonPolicyDefined: runComparisonPolicy.baselineRunId === activeRunId,
    activeRunComparisonPolicyExplainsStatus:
      runComparisonPolicy.status === 'ready' || runComparisonPolicy.blockers.length > 0,
    activeRunPreservesSourceApplyGate:
      activeRun.gates.sourceApproval === 'pending' &&
      activeRun.gates.sourceApplyGuard === 'blocked-by-approval',
    runArtifactsRemainOutsidePlanDirectory: runs.every(run => run.runDir.startsWith(artifactRoot)),
  },
};

await writeFile(outputPath, `${JSON.stringify(index, null, 2)}\n`);
console.log(`design editor run index exported: ${path.relative(repoRoot, outputPath)}`);
