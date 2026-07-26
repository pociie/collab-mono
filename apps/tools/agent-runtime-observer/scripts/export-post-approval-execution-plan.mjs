import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-09-module-priority-preview-scaffold';
const artifactRoot = 'resources/artifacts/design-editor';
const runDir = `${artifactRoot}/runs/${runId}`;
const outputJsonPath = `${runDir}/post-approval-execution-plan.json`;
const outputMdPath = `${runDir}/post-approval-execution-plan.md`;

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

async function readJsonIfExists(relativePath) {
  try {
    return await readJson(relativePath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function artifact(filename) {
  return `${runDir}/${filename}`;
}

function command(scriptName, args = '') {
  return `npm --workspace @collab/tool-agent-runtime-observer run ${scriptName}${args ? ` -- ${args}` : ''}`;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function renderMarkdown(report) {
  const optionRows = report.approvalDecisionOptions
    .map(
      option =>
        `| \`${option.decisionId}\` | ${option.allowed ? 'yes' : 'no'} | ${option.resultingStatus} | ${option.resultingApprovedModes.join(', ') || 'none'} |`,
    )
    .join('\n');
  const stageRows = report.executionStages
    .map(
      stage =>
        `| ${stage.order} | \`${stage.id}\` | ${stage.status} | ${stage.owner} | ${stage.purpose} |`,
    )
    .join('\n');
  const stageDetails = report.executionStages
    .map(stage =>
      [
        `### ${stage.id}`,
        '',
        `Status: \`${stage.status}\``,
        '',
        'Required before:',
        ...(stage.requiredBefore.length
          ? stage.requiredBefore.map(item => `- ${item}`)
          : ['- none']),
        '',
        'Evidence:',
        ...stage.evidence.map(item => `- \`${item}\``),
        '',
        'Commands:',
        ...(stage.commands.length ? stage.commands.map(item => `- \`${item}\``) : ['- none']),
        '',
        'Blocked commands:',
        ...(stage.blockedCommands.length
          ? stage.blockedCommands.map(item => `- \`${item}\``)
          : ['- none']),
      ].join('\n'),
    )
    .join('\n\n');

  return `# Post Approval Execution Plan

## Summary

| Field | Value |
|---|---|
| run | \`${report.runId}\` |
| status | ${report.status} |
| validation | ${report.currentGateSummary.validation} |
| source approval | ${report.currentGateSummary.sourceApproval} |
| approval readiness | ${report.currentGateSummary.approvalReadiness} |
| source apply work | ${report.currentGateSummary.sourceApplyWork} |
| source apply guard | ${report.currentGateSummary.sourceApplyGuard} |
| score delta comparison | ${report.currentGateSummary.scoreDeltaComparison} |

## Approval Decisions

| Decision | Allowed | Resulting status | Approved modes |
|---|---|---|---|
${optionRows}

## Execution Stages

| Order | Stage | Status | Owner | Purpose |
|---:|---|---|---|---|
${stageRows}

## Stage Details

${stageDetails}

## Notes

${report.notes.map(note => `- ${note}`).join('\n')}
`;
}

const [
  manifest,
  nextAction,
  legacyDecisionPacket,
  currentDecisionPacket,
  currentDecisionValidation,
  approval,
  legacyReadiness,
  postApplyReadiness,
  guardReport,
  sourceApplyWorkPackets,
  sourceApplyWorkReport,
  scoreComparison,
] = await Promise.all([
  readJsonIfExists(artifact('run-manifest.json')),
  readJsonIfExists(artifact('next-action-report.json')),
  readJsonIfExists(artifact('source-approval-decision-packet.json')),
  readJsonIfExists(artifact('current-source-apply-approval-decision-packet.json')),
  readJsonIfExists(artifact('current-source-apply-approval-decision-validation-report.json')),
  readJson(artifact('source-apply-approval.json')),
  readJsonIfExists(artifact('source-approval-readiness-report.json')),
  readJsonIfExists(artifact('post-apply-visual-validation-readiness.json')),
  readJsonIfExists(artifact('source-apply-guard-report.json')),
  readJson(artifact('source-apply-work-packets.json')),
  readJson(artifact('source-apply-work-report.json')),
  readJsonIfExists(artifact('score-delta-comparison.json')),
]);

const decisionPacket = currentDecisionPacket || legacyDecisionPacket;
const readiness = legacyReadiness || postApplyReadiness;

assert(decisionPacket, 'Post approval execution plan requires a source approval decision packet.');
assert(readiness, 'Post approval execution plan requires readiness evidence.');
if (manifest) assert(manifest.runId === runId, 'Run manifest must reference the requested run id.');
if (nextAction)
  assert(nextAction.runId === runId, 'Next action report must reference the requested run id.');
assert(decisionPacket.runId === runId, 'Decision packet must reference the requested run id.');
assert(approval.runId === runId, 'Approval packet must reference the requested run id.');
assert(readiness.runId === runId, 'Approval readiness report must reference the requested run id.');
assert(
  sourceApplyWorkPackets.runId === runId,
  'Source apply work packets must reference the requested run id.',
);
assert(
  sourceApplyWorkReport.runId === runId,
  'Source apply work report must reference the requested run id.',
);
if (scoreComparison)
  assert(
    scoreComparison.runId === runId,
    'Score delta comparison must reference the requested run id.',
  );

const currentDecisionMode = currentDecisionPacket != null;
const currentDecisionValidationPassed =
  currentDecisionValidation?.schemaVersion === 'schema-validation-report/v1' &&
  currentDecisionValidation.summary?.failedCount === 0 &&
  currentDecisionValidation.assertions?.allValidationsPassed === true;

const manualDecisionAction = nextAction?.actions?.find(
  action => action.id === 'manual-approval-decision',
) || {
  status: decisionPacket.packetStatus === 'ready-for-manual-decision' ? 'ready' : 'blocked',
  blockedCommands: [],
};
const sourceApplyAction = nextAction?.actions?.find(
  action => action.id === 'approved-source-apply-follow-up',
) || {
  blockedCommands: postApplyReadiness?.blockedCommands?.map(item => item.command) || [],
};
const validationAction = nextAction?.actions?.find(
  action => action.id === 'post-apply-validation-follow-up',
) || {
  blockedCommands: postApplyReadiness?.blockedCommands?.map(item => item.command) || [],
};
const guardBlocksPendingWrites = guardReport
  ? guardReport.status === 'pass' &&
    guardReport.attempts.every(attempt => attempt.blocked && attempt.matchedApprovalGuard)
  : true;
const destructiveWritesCurrentlyBlocked =
  guardBlocksPendingWrites &&
  sourceApplyWorkReport.status === 'blocked-pending-approval' &&
  approval.status === 'pending';
const sourceApplyCompleted =
  approval.status === 'approved' &&
  approval.approvedModes.includes('apply') &&
  sourceApplyWorkReport.mode === 'apply' &&
  sourceApplyWorkReport.status === 'pass' &&
  scoreComparison?.status !== 'no-source-apply';
const validationSummary =
  manifest?.statuses?.validation ||
  (currentDecisionValidationPassed
    ? 'current-approval-decision-validated'
    : 'current-approval-decision-not-validated');
const approvalReadinessPassed = currentDecisionMode
  ? decisionPacket.assertions?.preApplyEvidenceReady === true && currentDecisionValidationPassed
  : readiness.failedEvidenceCount === 0 &&
    readiness.missingEvidence.length === 0 &&
    (readiness.readyForCoordinatorReview || approval.status === 'approved');
const approvalDecisionOptions = decisionPacket.availableDecisions.map(decision => ({
  decisionId: decision.id,
  label: decision.label,
  allowed: decision.allowed,
  resultingStatus: decision.resultingStatus,
  resultingApprovedModes: decision.resultingApprovedModes,
  proposalCommand: currentDecisionMode
    ? command(
        'design-editor:export-current-source-apply-approval-decision',
        `${runId} --decision ${decision.id} --with-proposal`,
      )
    : command('design-editor:export-source-approval-proposal', `--decision ${decision.id}`),
  dryRunApprovalUpdateCommand: command('design-editor:apply-source-approval-proposal', runId),
  applyApprovalUpdateCommand: command(
    'design-editor:apply-source-approval-proposal',
    `${runId} --apply --confirm-source-approval-update`,
  ),
  destructiveSourceWriteEnabledAfterManualApply:
    decision.resultingStatus === 'approved' && decision.resultingApprovedModes.includes('apply'),
}));
const approvedDecisionAvailable = approvalDecisionOptions.some(
  option => option.allowed && option.destructiveSourceWriteEnabledAfterManualApply,
);
const approvalDecisionOptionsAvailable = sourceApplyCompleted || approvedDecisionAvailable;

const executionStages = [
  {
    id: 'select-approval-decision',
    order: 1,
    owner: 'coordinator',
    status: manualDecisionAction?.status === 'ready' ? 'ready' : 'blocked',
    purpose:
      'Choose whether to keep pending, approve apply, approve apply and revert, reject, or block the source apply request.',
    requiredBefore: [
      currentDecisionMode
        ? 'current-source-apply-approval-decision-validation-report.json has no failed evidence'
        : 'source-approval-readiness-report.json has no failed evidence',
      currentDecisionMode
        ? 'current-source-apply-approval-decision-packet.json exposes allowed decisions'
        : 'source-approval-decision-packet.json exposes allowed decisions',
      'destructive source writes remain blocked before decision',
    ],
    evidence: [
      nextAction
        ? artifact('next-action-report.json')
        : artifact('post-apply-visual-validation-readiness.json'),
      currentDecisionMode
        ? artifact('post-apply-visual-validation-readiness.json')
        : artifact('source-approval-readiness-report.json'),
      currentDecisionMode
        ? artifact('current-source-apply-approval-decision-packet.json')
        : artifact('source-approval-decision-packet.json'),
      ...(currentDecisionMode
        ? [artifact('current-source-apply-approval-decision-validation-report.json')]
        : []),
      artifact('source-approval-update-proposal.json'),
    ],
    commands: approvalDecisionOptions
      .filter(option => option.allowed)
      .map(option => option.proposalCommand),
    blockedCommands: manualDecisionAction?.blockedCommands || [],
  },
  {
    id: 'apply-approval-metadata',
    order: 2,
    owner: 'coordinator',
    status: approval.status === 'approved' ? 'complete' : 'waiting-for-approval',
    purpose:
      'Apply the selected approval metadata only after the coordinator has reviewed the non-mutating proposal and dry-run report.',
    requiredBefore: [
      'selected source-approval-update-proposal.json matches the intended decision',
      'source-approval-update-apply-report.json passes in dry-run mode',
      'coordinator explicitly accepts approval metadata mutation',
    ],
    evidence: [
      artifact('source-approval-update-proposal.json'),
      artifact('source-approval-update-apply-report.json'),
      artifact('source-apply-approval.json'),
    ],
    commands: [
      command('design-editor:apply-source-approval-proposal', runId),
      command(
        'design-editor:apply-source-approval-proposal',
        `${runId} --apply --confirm-source-approval-update`,
      ),
    ],
    blockedCommands:
      approval.status === 'approved'
        ? []
        : [
            command(
              'design-editor:apply-source-apply-work',
              `${runId} --apply --confirm-source-apply-work`,
            ),
          ],
  },
  {
    id: 'bounded-source-apply',
    order: 3,
    owner: 'design editor tool',
    status:
      sourceApplyWorkReport.mode === 'apply' && sourceApplyWorkReport.status === 'pass'
        ? 'complete'
        : approval.status === 'approved'
          ? 'ready'
          : 'waiting-for-approval',
    purpose:
      'Run bounded source apply for queue-promoted work packets only after approval allows apply mode.',
    requiredBefore: [
      'source-apply-approval.json status is approved',
      'approvedModes includes apply',
      'source-apply-work-packets.json and dry-run source-apply-work-report.json pass',
    ],
    evidence: [
      artifact('source-apply-work-packets.json'),
      artifact('source-apply-work-report.json'),
      ...(guardReport ? [artifact('source-apply-guard-report.json')] : []),
    ],
    commands: [
      command('design-editor:apply-source-apply-work', runId),
      command(
        'design-editor:apply-source-apply-work',
        `${runId} --apply --confirm-source-apply-work`,
      ),
    ],
    blockedCommands: sourceApplyAction?.blockedCommands || [],
  },
  {
    id: 'post-apply-validation',
    order: 4,
    owner: 'visual parity remediation loop',
    status: sourceApplyCompleted
      ? 'complete'
      : approval.status === 'approved'
        ? 'follow-up'
        : 'waiting-for-approval',
    purpose:
      'Refresh visual audit and score movement after approved source apply so the loop can prove design movement or regression.',
    requiredBefore: [
      'bounded source apply has completed',
      'source files and generated run artifacts are refreshed',
      'score delta baseline remains available for comparison',
    ],
    evidence: [
      artifact('visual-audit-run.json'),
      artifact('score-delta-baseline.json'),
      artifact('score-delta-summary.json'),
      artifact('score-delta-comparison.json'),
      artifact('validation-result.json'),
    ],
    commands: [
      command('design-editor:run-visual-audit', runId),
      command('design-editor:export-score-delta', runId),
      command('design-editor:export-score-comparison', runId),
      command('design-editor:refresh-run', `${runId} --run-visual-audit`),
    ],
    blockedCommands: validationAction?.blockedCommands || [],
  },
];

const report = {
  schemaVersion: 'post-approval-execution-plan/v1',
  id: `post-approval-execution-plan-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  status: sourceApplyCompleted
    ? 'complete'
    : approval.status === 'approved'
      ? 'ready-after-approval'
      : approvalReadinessPassed && destructiveWritesCurrentlyBlocked
        ? 'waiting-for-manual-approval'
        : 'blocked',
  currentGateSummary: {
    validation: validationSummary,
    sourceApproval: approval.status,
    approvalReadiness: currentDecisionMode ? decisionPacket.packetStatus : readiness.recommendation,
    sourceApplyWork: sourceApplyWorkReport.status,
    sourceApplyGuard: destructiveWritesCurrentlyBlocked
      ? 'blocked-by-approval'
      : approval.status === 'approved'
        ? 'approval-allows-requested-mode'
        : 'not-blocked',
    scoreDeltaComparison: scoreComparison?.status || 'not-captured',
  },
  approvalDecisionOptions,
  executionStages,
  assertions: {
    referencesNextActionReport: Boolean(
      (nextAction || postApplyReadiness) &&
      manualDecisionAction &&
      sourceApplyAction &&
      validationAction,
    ),
    approvalReadinessPassed,
    approvalDecisionOptionsAvailable:
      approvalDecisionOptions.length > 0 && approvalDecisionOptionsAvailable,
    destructiveWritesCurrentlyBlocked,
    includesBoundedSourceApply: executionStages.some(stage => stage.id === 'bounded-source-apply'),
    includesPostApplyValidation: executionStages.some(
      stage => stage.id === 'post-apply-validation',
    ),
    dynamicDataPreserved:
      sourceApplyWorkPackets.assertions?.allPacketsPreserveDynamicData === true &&
      sourceApplyWorkReport.assertions?.dynamicDataPreserved === true,
    planDoesNotWriteSource: true,
  },
  notes: [
    'This plan is an execution guide only; exporting it does not mutate approval metadata or source files.',
    'Approval metadata mutation still requires --apply --confirm-source-approval-update.',
    'Destructive source writes still require source-apply-approval.json to approve the requested mode plus explicit source apply confirmation flags.',
    `Current source apply work packet count: ${sourceApplyWorkPackets.packets?.length || 0}.`,
  ],
};

assert(
  report.assertions.referencesNextActionReport,
  'Post approval plan must reference next-action stages.',
);
assert(
  report.assertions.approvalReadinessPassed,
  'Post approval plan requires passed approval readiness evidence.',
);
assert(
  report.assertions.approvalDecisionOptionsAvailable,
  'Post approval plan requires approval decision options.',
);
assert(
  report.assertions.destructiveWritesCurrentlyBlocked || approval.status === 'approved',
  'Post approval plan must prove destructive writes are blocked before approval or allowed by approval after review.',
);
assert(
  report.assertions.includesBoundedSourceApply,
  'Post approval plan must include bounded source apply.',
);
assert(
  report.assertions.includesPostApplyValidation,
  'Post approval plan must include post-apply validation.',
);
assert(report.assertions.dynamicDataPreserved, 'Post approval plan must preserve dynamic data.');
assert(report.assertions.planDoesNotWriteSource, 'Post approval plan must not write source.');

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));

console.log(`post approval execution plan exported: ${outputJsonPath}`);
