import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-11-figma-settings-evidence-discovery';
const runDir = `resources/artifacts/design-editor/runs/${runId}`;
const outputJsonPath = `${runDir}/post-approval-execution-plan-validation-report.json`;
const outputMdPath = `${runDir}/post-approval-execution-plan-validation-report.md`;

function artifact(filename) {
  return `${runDir}/${filename}`;
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

function validation(id, passed, evidence, message) {
  return {
    id,
    artifact: evidence,
    schema: 'semantic/post-approval-execution-plan',
    mode: 'document',
    status: passed ? 'pass' : 'fail',
    errorCount: passed ? 0 : 1,
    errors: passed ? [] : [{ path: '$', message }],
  };
}

function findStage(plan, id) {
  return plan.executionStages.find(stage => stage.id === id);
}

function includesRunId(command) {
  return command.includes(` ${runId}`) || command.endsWith(` ${runId}`);
}

function renderMarkdown(report) {
  const rows = report.validations
    .map(item => `| \`${item.id}\` | ${item.status} | ${item.errorCount} | \`${item.artifact}\` |`)
    .join('\n');
  const failures = report.validations
    .filter(item => item.status === 'fail')
    .flatMap(item => item.errors.map(error => `- \`${item.id}\`: ${error.message}`));

  return `# Post Approval Execution Plan Validation

## Summary

| Field | Value |
|---|---:|
| artifact count | ${report.summary.artifactCount} |
| schema count | ${report.summary.schemaCount} |
| passed | ${report.summary.passedCount} |
| failed | ${report.summary.failedCount} |
| errors | ${report.summary.errorCount} |

## Validations

| Id | Status | Errors | Evidence |
|---|---|---:|---|
${rows}

## Failures

${failures.length ? failures.join('\n') : '- none'}

## Notes

${report.notes.map(note => `- ${note}`).join('\n')}
`;
}

const [
  plan,
  approval,
  sourceApplyWorkReport,
  sourceApplyWorkPackets,
  decisionPacket,
  decisionValidation,
  readiness,
  scoreComparison,
] = await Promise.all([
  readJson(artifact('post-approval-execution-plan.json')),
  readJson(artifact('source-apply-approval.json')),
  readJson(artifact('source-apply-work-report.json')),
  readJson(artifact('source-apply-work-packets.json')),
  readJson(artifact('current-source-apply-approval-decision-packet.json')),
  readJson(artifact('current-source-apply-approval-decision-validation-report.json')),
  readJson(artifact('post-apply-visual-validation-readiness.json')),
  readJson(artifact('score-delta-comparison.json')),
]);

const selectStage = findStage(plan, 'select-approval-decision');
const approvalStage = findStage(plan, 'apply-approval-metadata');
const sourceApplyStage = findStage(plan, 'bounded-source-apply');
const validationStage = findStage(plan, 'post-apply-validation');
const stageIds = plan.executionStages.map(stage => stage.id);
const approvalUpdateCommands = [
  ...plan.approvalDecisionOptions.flatMap(option => [
    option.dryRunApprovalUpdateCommand,
    option.applyApprovalUpdateCommand,
  ]),
  ...(approvalStage?.commands || []),
].filter(command => command.includes('design-editor:apply-source-approval-proposal'));
const destructiveSourceApplyCommand = `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work -- ${runId} --apply --confirm-source-apply-work`;
const blockedCommands = plan.executionStages.flatMap(stage => stage.blockedCommands || []);
const sourceApplyOperationCount = sourceApplyWorkPackets.packets.flatMap(
  packet => packet.sourceOperations || [],
).length;
const approvalPending = approval.status === 'pending';
const sourceApplyCompleted =
  approval.status === 'approved' &&
  approval.approvedModes.includes('apply') &&
  sourceApplyWorkReport.mode === 'apply' &&
  sourceApplyWorkReport.status === 'pass' &&
  sourceApplyWorkReport.destructiveWriteAllowed === true &&
  scoreComparison?.sourceApplyStatus === 'source-applied';
const gateSummaryMatchesInputs =
  plan.currentGateSummary.sourceApproval === approval.status &&
  plan.currentGateSummary.sourceApplyWork === sourceApplyWorkReport.status &&
  plan.currentGateSummary.approvalReadiness === decisionPacket.packetStatus;
const destructiveSourceApplyStateValid = approvalPending
  ? sourceApplyWorkReport.status === 'blocked-pending-approval' &&
    blockedCommands.includes(destructiveSourceApplyCommand)
  : approval.status === 'approved' &&
    approval.approvedModes.includes('apply') &&
    !blockedCommands.includes(destructiveSourceApplyCommand);
const readinessStateValid =
  readiness.assertions?.readinessDoesNotWriteSource === true &&
  (readiness.assertions?.visualAuditRequiresNonRevertedApply === true ||
    (sourceApplyCompleted &&
      readiness.status === 'ready' &&
      readiness.assertions?.visualAuditRequiresNonRevertedApply === false &&
      readiness.missingArtifacts?.length === 0 &&
      readiness.nextActions?.length === 0));
const planStatusValid = sourceApplyCompleted
  ? plan.status === 'complete' &&
    selectStage?.status === 'blocked' &&
    approvalStage?.status === 'complete' &&
    sourceApplyStage?.status === 'complete' &&
    validationStage?.status === 'complete'
  : plan.status === 'waiting-for-manual-approval' &&
    selectStage?.status === 'ready' &&
    approvalStage?.status === 'waiting-for-approval' &&
    sourceApplyStage?.status === 'waiting-for-approval' &&
    validationStage?.status === 'waiting-for-approval';

const validations = [
  validation(
    'plan-references-current-run',
    plan.runId === runId &&
      approval.runId === runId &&
      sourceApplyWorkReport.runId === runId &&
      decisionPacket.runId === runId &&
      readiness.runId === runId,
    artifact('post-approval-execution-plan.json'),
    'Plan and input artifacts must all reference the requested run id.',
  ),
  validation(
    'required-stage-order',
    JSON.stringify(stageIds) ===
      JSON.stringify([
        'select-approval-decision',
        'apply-approval-metadata',
        'bounded-source-apply',
        'post-apply-validation',
      ]),
    artifact('post-approval-execution-plan.json'),
    'Execution stages must remain in approval, approval metadata, source apply, and validation order.',
  ),
  validation(
    'current-gate-summary-matches-inputs',
    gateSummaryMatchesInputs,
    artifact('post-approval-execution-plan.json'),
    'Current gate summary must match approval, source apply work, and decision packet status.',
  ),
  validation(
    'current-validation-summary-recorded',
    plan.currentGateSummary.validation === 'current-approval-decision-validated',
    artifact('post-approval-execution-plan.json'),
    'Current source apply plans must summarize the passed current approval decision validation instead of leaving validation not-recorded.',
  ),
  validation(
    'approval-update-commands-are-run-scoped',
    approvalUpdateCommands.length > 0 && approvalUpdateCommands.every(includesRunId),
    artifact('post-approval-execution-plan.json'),
    'Every source approval update command must include the active run id so it cannot fall back to the default run.',
  ),
  validation(
    'destructive-source-apply-blocked-before-approval',
    destructiveSourceApplyStateValid,
    artifact('post-approval-execution-plan.json'),
    'Pending approval must block confirmed source apply; approved post-apply plans must unblock the already-confirmed source apply command.',
  ),
  validation(
    'decision-validation-passed',
    decisionValidation.schemaVersion === 'schema-validation-report/v1' &&
      decisionValidation.summary?.failedCount === 0 &&
      decisionValidation.assertions?.allValidationsPassed === true,
    artifact('current-source-apply-approval-decision-validation-report.json'),
    'Current source apply approval decision validation must pass before the post-approval plan is actionable.',
  ),
  validation(
    'readiness-remains-non-mutating',
    readinessStateValid,
    artifact('post-apply-visual-validation-readiness.json'),
    'Readiness evidence must remain non-mutating and either require non-reverted evidence before apply or record ready state after completed apply.',
  ),
  validation(
    'dynamic-data-preserved',
    sourceApplyWorkPackets.assertions?.allPacketsPreserveDynamicData === true &&
      sourceApplyWorkReport.assertions?.dynamicDataPreserved === true &&
      plan.assertions?.dynamicDataPreserved === true,
    artifact('source-apply-work-report.json'),
    'Post-approval plan must preserve runtime/dynamic data across source apply work evidence.',
  ),
  validation(
    'source-apply-work-has-current-operations',
    sourceApplyOperationCount > 0 &&
      sourceApplyWorkReport.operationCount === sourceApplyOperationCount &&
      sourceApplyWorkReport.assertions?.allPacketOperationsResolveCssVariables === true,
    artifact('source-apply-work-packets.json'),
    'Current source apply work packets must contain concrete CSS variable operations and the dry-run report must cover them.',
  ),
  validation(
    'plan-is-non-mutating',
    plan.assertions?.planDoesNotWriteSource === true && planStatusValid,
    artifact('post-approval-execution-plan.json'),
    'Exported post-approval plan must remain non-mutating and match the current pending or completed post-apply phase.',
  ),
];

const failedCount = validations.filter(item => item.status === 'fail').length;
const errorCount = validations.reduce((total, item) => total + item.errorCount, 0);
const report = {
  schemaVersion: 'schema-validation-report/v1',
  id: `post-approval-execution-plan-validation-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  summary: {
    artifactCount: validations.length,
    schemaCount: 1,
    passedCount: validations.length - failedCount,
    failedCount,
    errorCount,
  },
  validations,
  assertions: {
    allArtifactsParsed: true,
    allMappedArtifactsValidated: failedCount === 0,
    allSchemasParsed: true,
    allValidationsPassed: failedCount === 0,
    approvalUpdateCommandsScopedToRun: approvalUpdateCommands.every(includesRunId),
    destructiveSourceApplyBlockedBeforeApproval: destructiveSourceApplyStateValid,
    planRemainsNonMutating: plan.assertions?.planDoesNotWriteSource === true,
    currentValidationSummaryRecorded:
      plan.currentGateSummary.validation === 'current-approval-decision-validated',
    sourceApplyWorkHasCurrentOperations: sourceApplyOperationCount > 0,
  },
  notes: [
    'This semantic validator checks the approval/source-apply runbook against current-run artifacts.',
    'It does not mutate approval metadata, queue state, source files, or visual audit artifacts.',
  ],
};

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));

if (failedCount > 0) {
  throw new Error(
    `post approval execution plan validation failed for ${failedCount} checks; see ${outputJsonPath}`,
  );
}

console.log(`post approval execution plan validation passed: ${outputJsonPath}`);
