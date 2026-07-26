import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-09-module-priority-preview-scaffold';
const artifactRoot = 'resources/artifacts/design-editor';
const runDir = `${artifactRoot}/runs/${runId}`;
const outputJsonPath = `${runDir}/next-action-report.json`;
const outputMdPath = `${runDir}/next-action-report.md`;

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

function artifact(filename) {
  return `${runDir}/${filename}`;
}

function renderMarkdown(report) {
  const rows = report.actions
    .map(
      action =>
        `| ${action.priority} | \`${action.id}\` | ${action.status} | ${action.owner} | ${action.summary} |`,
    )
    .join('\n');
  const evidence = report.actions
    .map(action =>
      [
        `### ${action.id}`,
        '',
        `Reason: ${action.reason}`,
        '',
        'Evidence:',
        ...action.evidence.map(item => `- \`${item}\``),
        '',
        'Allowed commands:',
        ...(action.allowedCommands.length
          ? action.allowedCommands.map(item => `- \`${item}\``)
          : ['- none']),
        '',
        'Blocked commands:',
        ...(action.blockedCommands.length
          ? action.blockedCommands.map(item => `- \`${item}\``)
          : ['- none']),
      ].join('\n'),
    )
    .join('\n\n');

  return `# Next Action Report

## Summary

| Field | Value |
|---|---|
| status | ${report.status} |
| validation | ${report.currentGateSummary.validation} |
| preview review | ${report.currentGateSummary.previewReview} |
| source approval | ${report.currentGateSummary.sourceApproval} |
| approval readiness | ${report.currentGateSummary.approvalReadiness} |
| source apply guard | ${report.currentGateSummary.sourceApplyGuard} |
| source apply work | ${report.currentGateSummary.sourceApplyWork} |
| score delta comparison | ${report.currentGateSummary.scoreDeltaComparison} |

## Actions

| Priority | Id | Status | Owner | Summary |
|---:|---|---|---|---|
${rows}

## Details

${evidence}
`;
}

const manifest = await readJson(artifact('run-manifest.json'));
const readiness = await readJson(artifact('source-approval-readiness-report.json'));
const decisionPacket = await readJson(artifact('source-approval-decision-packet.json'));
const proposal = await readJson(artifact('source-approval-update-proposal.json'));
const approvalApplyReport = await readJson(artifact('source-approval-update-apply-report.json'));
const sourceApplyWorkReport = await readJson(artifact('source-apply-work-report.json'));
const refreshReport = await readJson(artifact('refresh-report.json'));
const schemaValidation = await readJson(artifact('schema-validation-report.json'));

const destructiveWritesRemainBlocked =
  manifest.sourceApplyGuardReport.blockedAttempts === manifest.sourceApplyGuardReport.attempts &&
  sourceApplyWorkReport.status === 'blocked-pending-approval' &&
  !manifest.sourceApprovalUpdateApplyReport.destructiveWriteAllowed;
const readinessEvidencePassed =
  readiness.failedEvidenceCount === 0 &&
  readiness.missingEvidence.length === 0 &&
  readiness.assertions.reviewArtifactsExist &&
  readiness.assertions.destructiveWritesRemainGated;
const manualDecisionRequired =
  decisionPacket.packetStatus === 'ready-for-manual-decision' &&
  decisionPacket.assertions.approvedDecisionsRequireManualCoordinatorAction;
const refreshArtifactsCurrent =
  refreshReport.status === 'pass' &&
  schemaValidation.assertions.allValidationsPassed &&
  manifest.crossReference.validationReferencesSourcePatchPlan;
const sourceApplyCompleted =
  manifest.sourceApproval.status === 'approved' &&
  manifest.sourceApplyReport.mode === 'apply' &&
  sourceApplyWorkReport.mode === 'apply' &&
  sourceApplyWorkReport.status === 'pass' &&
  manifest.scoreDeltaComparison.status !== 'no-source-apply';
const allowedDecisionCommands = decisionPacket.availableDecisions
  .filter(decision => decision.allowed)
  .map(
    decision =>
      `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-approval-proposal -- --decision ${decision.id}`,
  );

const report = {
  schemaVersion: 'next-action-report/v1',
  id: `next-action-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  status: sourceApplyCompleted
    ? 'complete'
    : manualDecisionRequired && readinessEvidencePassed && destructiveWritesRemainBlocked
      ? 'ready-for-manual-approval-decision'
      : 'needs-refresh',
  currentGateSummary: {
    validation: manifest.statuses.validation,
    previewReview:
      manifest.previewReviewReport.rejectedCount === 0 &&
      manifest.previewReviewReport.pendingCount === 0
        ? 'accepted'
        : 'needs-review',
    sourceApproval: manifest.sourceApproval.status,
    approvalReadiness: readiness.recommendation,
    sourceApplyGuard: destructiveWritesRemainBlocked
      ? 'blocked-by-approval'
      : manifest.sourceApproval.status === 'approved'
        ? 'approval-allows-requested-mode'
        : 'not-blocked',
    sourceApplyWork: sourceApplyWorkReport.status,
    scoreDeltaComparison: manifest.scoreDeltaComparison.status,
  },
  actions: [
    {
      id: 'manual-approval-decision',
      priority: 1,
      status: sourceApplyCompleted ? 'follow-up' : manualDecisionRequired ? 'ready' : 'blocked',
      owner: 'coordinator',
      summary: 'Choose a manual source approval decision before destructive source writes.',
      reason: sourceApplyCompleted
        ? 'Approval metadata has already been applied and source apply evidence is available.'
        : 'Approval readiness has passed, but source-apply-approval.json remains pending and the decision packet intentionally does not mutate approval state.',
      evidence: [
        artifact('source-approval-readiness-report.json'),
        artifact('source-approval-decision-packet.json'),
        artifact('source-approval-update-proposal.json'),
        artifact('source-approval-update-apply-report.json'),
      ],
      allowedCommands: [
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-approval-decision',
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-approval-proposal',
        ...allowedDecisionCommands,
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-approval-proposal',
      ],
      blockedCommands: [
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-plan -- --write-source --confirm-source-apply',
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work -- --write-source --confirm-source-apply',
      ],
    },
    {
      id: 'approved-source-apply-follow-up',
      priority: 2,
      status: sourceApplyCompleted
        ? 'follow-up'
        : manifest.sourceApproval.status === 'approved'
          ? 'ready'
          : 'pending-approval',
      owner: 'design editor tool',
      summary: 'Run bounded source apply only after approval explicitly allows the requested mode.',
      reason: sourceApplyCompleted
        ? 'Bounded source apply has completed for approved source work.'
        : 'Source apply work packets and dry-run reports are ready, but destructive writes remain blocked until approval changes.',
      evidence: [
        artifact('source-apply-work-packets.json'),
        artifact('source-apply-work-report.json'),
        artifact('source-apply-work-revert-report.json'),
        artifact('source-apply-guard-report.json'),
      ],
      allowedCommands: [
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work',
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- revert-source-apply-work',
      ],
      blockedCommands: [
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work -- --write-source --confirm-source-apply',
      ],
    },
    {
      id: 'post-apply-validation-follow-up',
      priority: 3,
      status: sourceApplyCompleted
        ? 'follow-up'
        : manifest.sourceApproval.status === 'approved'
          ? 'follow-up'
          : 'pending-approval',
      owner: 'visual parity remediation loop',
      summary: 'Refresh visual audit and score delta after approved source apply.',
      reason: sourceApplyCompleted
        ? 'Post-apply score comparison is available.'
        : 'Current score comparison status is expected to be no-source-apply until source changes are approved and applied.',
      evidence: [
        artifact('visual-audit-run.json'),
        artifact('score-delta-summary.json'),
        artifact('score-delta-comparison.json'),
      ],
      allowedCommands: [
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- run-visual-audit',
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-score-delta',
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-score-comparison',
      ],
      blockedCommands: [],
    },
  ],
  assertions: {
    manualDecisionRequired,
    destructiveWritesRemainBlocked: destructiveWritesRemainBlocked || sourceApplyCompleted,
    readinessEvidencePassed,
    dynamicDataPreserved:
      manifest.crossReference.previewReviewPreservesDynamicData &&
      manifest.crossReference.sourceApplyWorkPacketsPreserveDynamicData &&
      manifest.crossReference.sourceApplyWorkReportPreservesDynamicData,
    refreshArtifactsCurrent,
  },
  notes: [
    'This report makes the run index next action strings machine-readable for tools.',
    'It intentionally keeps destructive write commands in blockedCommands while source approval is pending.',
    `Default approval proposal remains ${proposal.selectedDecisionId}; dry-run approval apply status is ${approvalApplyReport.status}.`,
    `Allowed approval decisions: ${decisionPacket.availableDecisions
      .filter(decision => decision.allowed)
      .map(decision => decision.id)
      .join(', ')}.`,
  ],
};

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));
console.log(`next action report exported: ${outputJsonPath}`);
