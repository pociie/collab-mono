import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-11-figma-settings-evidence-discovery';
const runDir = `resources/artifacts/design-editor/runs/${runId}`;
const planPath = 'resources/plan/design/design-editor-figma-settings-redesign-plan.md';
const outputJsonPath = `${runDir}/post-apply-visual-validation-readiness.json`;
const outputMdPath = `${runDir}/post-apply-visual-validation-readiness.md`;

async function exists(relativePath) {
  try {
    await access(path.join(repoRoot, relativePath));
    return true;
  } catch {
    return false;
  }
}

async function readJsonIfExists(relativePath) {
  if (!(await exists(relativePath))) {
    return null;
  }
  return JSON.parse(await readFile(path.join(repoRoot, relativePath), 'utf8'));
}

function artifact(filename) {
  return `${runDir}/${filename}`;
}

function check(id, passed, evidence, passReason, missingReason, blocked = false) {
  return {
    id,
    status: passed ? 'pass' : blocked ? 'blocked' : 'missing',
    evidence,
    reason: passed ? passReason : missingReason,
  };
}

function renderMarkdown(report) {
  const checks = report.checks
    .map(
      item =>
        `| \`${item.id}\` | ${item.status} | ${item.reason} | ${item.evidence.map(value => `\`${value}\``).join('<br>')} |`,
    )
    .join('\n');
  const blocked = report.blockedCommands
    .map(item =>
      [
        `### ${item.command}`,
        '',
        item.reason,
        '',
        'Requires:',
        ...item.requires.map(requirement => `- \`${requirement}\``),
      ].join('\n'),
    )
    .join('\n\n');
  const actions = report.nextActions
    .map(item =>
      [
        `### ${item.id}`,
        '',
        `Owner: ${item.owner}`,
        '',
        item.summary,
        '',
        'Produces:',
        ...item.produces.map(produced => `- \`${produced}\``),
      ].join('\n'),
    )
    .join('\n\n');

  return `# Post Apply Visual Validation Readiness

Status: \`${report.status}\`

## Checks

| Id | Status | Reason | Evidence |
|---|---|---|---|
${checks}

## Missing Artifacts

${report.missingArtifacts.map(item => `- \`${item}\``).join('\n') || '- none'}

## Ready Commands

${report.readyCommands.map(item => `- \`${item}\``).join('\n') || '- none'}

## Blocked Commands

${blocked || '- none'}

## Next Actions

${actions || '- none'}

## Notes

${report.notes.map(note => `- ${note}`).join('\n')}
`;
}

const [
  completionAudit,
  sourceApplyWorkPackets,
  sourceApplyApproval,
  sourceApplyWorkReport,
  visualAuditRun,
  scoreDeltaSummary,
  scoreDeltaComparison,
  validationResult,
  postApplyBridge,
  currentApprovalDecisionPacket,
  currentApprovalDecisionValidation,
  postApprovalPlanValidation,
  currentObserverPackageExists,
  staleObserverPackageExists,
] = await Promise.all([
  readJsonIfExists(artifact('plan-completion-audit.json')),
  readJsonIfExists(artifact('source-apply-work-packets.json')),
  readJsonIfExists(artifact('source-apply-approval.json')),
  readJsonIfExists(artifact('source-apply-work-report.json')),
  readJsonIfExists(artifact('visual-audit-run.json')),
  readJsonIfExists(artifact('score-delta-summary.json')),
  readJsonIfExists(artifact('score-delta-comparison.json')),
  readJsonIfExists(artifact('validation-result.json')),
  readJsonIfExists(artifact('post-apply-validation-bridge-smoke.json')),
  readJsonIfExists(artifact('current-source-apply-approval-decision-packet.json')),
  readJsonIfExists(artifact('current-source-apply-approval-decision-validation-report.json')),
  readJsonIfExists(artifact('post-approval-execution-plan-validation-report.json')),
  exists('apps/tools/agent-runtime-observer/package.json'),
  exists('apps/web/agent-runtime-observer/package.json'),
]);

const sourceApplyWorkPacketsExists = sourceApplyWorkPackets != null;
const sourceApplyApprovalExists = sourceApplyApproval != null;
const sourceApplyWorkReportExists = sourceApplyWorkReport != null;
const visualAuditRunExists = visualAuditRun != null;
const scoreDeltaSummaryExists = scoreDeltaSummary != null;
const scoreDeltaComparisonExists = scoreDeltaComparison != null;
const validationResultExists = validationResult != null;
const currentApprovalDecisionExists = currentApprovalDecisionPacket != null;
const currentApprovalDecisionValidationExists = currentApprovalDecisionValidation != null;
const postApprovalPlanValidationExists = postApprovalPlanValidation != null;
const sourcePacketsReady =
  sourceApplyWorkPackets?.schemaVersion === 'source-apply-work-packets/v1' &&
  sourceApplyWorkPackets.packets?.length > 0 &&
  sourceApplyWorkPackets.assertions?.allPacketsPreserveDynamicData === true;
const approvalReady =
  sourceApplyApproval?.schemaVersion === 'source-apply-approval/v1' &&
  sourceApplyApproval.status === 'approved' &&
  sourceApplyApproval.approvedModes?.includes('apply');
const nonRevertedApplyRecorded =
  sourceApplyWorkReport?.schemaVersion === 'source-apply-work-report/v1' &&
  sourceApplyWorkReport.mode === 'apply' &&
  sourceApplyWorkReport.status === 'pass' &&
  sourceApplyWorkReport.destructiveWriteRequested === true &&
  sourceApplyWorkReport.destructiveWriteAllowed === true;
const visualAuditReady =
  visualAuditRun?.schemaVersion === 'visual-audit-run/v1' &&
  visualAuditRun.runId === runId &&
  visualAuditRun.mode === 'executed' &&
  visualAuditRun.status === 'pass';
const scoreMovementReady =
  scoreDeltaSummary?.schemaVersion === 'score-delta-summary/v1' &&
  scoreDeltaSummary.status === 'source-applied' &&
  scoreDeltaComparison?.schemaVersion === 'score-delta-comparison/v1' &&
  scoreDeltaComparison.sourceApplyStatus === 'source-applied' &&
  ['improved', 'regressed', 'unchanged', 'mixed'].includes(scoreDeltaComparison.status);
const validationReady =
  validationResult?.schemaVersion === 'validation-result/v1' && validationResult.runId === runId;
const bridgeReady =
  postApplyBridge?.schemaVersion === 'design-editor/post-apply-validation-bridge-smoke/v1' &&
  postApplyBridge.status === 'pass';
const currentApprovalDecisionReady =
  currentApprovalDecisionPacket?.schemaVersion ===
    'current-source-apply-approval-decision-packet/v1' &&
  (currentApprovalDecisionPacket.packetStatus === 'ready-for-manual-decision' ||
    currentApprovalDecisionPacket.packetStatus === 'post-apply-complete') &&
  currentApprovalDecisionPacket.assertions?.preApplyEvidenceReady === true &&
  currentApprovalDecisionPacket.assertions?.decisionPacketDoesNotWriteSource === true &&
  currentApprovalDecisionPacket.assertions?.decisionPacketDoesNotMutateApproval === true;
const currentApprovalDecisionValidationReady =
  currentApprovalDecisionValidation?.schemaVersion === 'schema-validation-report/v1' &&
  currentApprovalDecisionValidation.summary?.failedCount === 0 &&
  currentApprovalDecisionValidation.assertions?.allValidationsPassed === true;
const postApprovalPlanValidationReady =
  postApprovalPlanValidation?.schemaVersion === 'schema-validation-report/v1' &&
  postApprovalPlanValidation.summary?.failedCount === 0 &&
  postApprovalPlanValidation.assertions?.allValidationsPassed === true &&
  postApprovalPlanValidation.assertions?.approvalUpdateCommandsScopedToRun === true &&
  postApprovalPlanValidation.assertions?.destructiveSourceApplyBlockedBeforeApproval === true &&
  postApprovalPlanValidation.assertions?.planRemainsNonMutating === true;

const checks = [
  check(
    'current-observer-package-path',
    currentObserverPackageExists === true && staleObserverPackageExists === false,
    ['apps/tools/agent-runtime-observer/package.json'],
    'Current workspace uses the tool package path for observer validation.',
    'Observer package path is not aligned with the current workspace.',
  ),
  check(
    'source-apply-work-packets-present',
    sourcePacketsReady,
    [artifact('source-apply-work-packets.json')],
    'Source apply work packets exist and preserve dynamic data.',
    'Current run does not yet have source apply work packets for non-reverted visual validation.',
  ),
  check(
    'source-apply-approval-approved',
    approvalReady,
    [artifact('source-apply-approval.json')],
    'Source apply approval exists and allows apply.',
    sourceApplyApprovalExists
      ? `Current run approval is ${sourceApplyApproval.status}; apply mode is not approved.`
      : 'Current run does not yet have coordinator approval for apply mode.',
    sourceApplyApprovalExists && !approvalReady,
  ),
  check(
    'non-reverted-source-apply-recorded',
    nonRevertedApplyRecorded,
    [artifact('source-apply-work-report.json')],
    'A destructive apply report is recorded for the current run.',
    sourceApplyWorkReportExists
      ? `Current run has a ${sourceApplyWorkReport.mode} report with status ${sourceApplyWorkReport.status}; it is not a destructive non-reverted apply.`
      : 'Current run does not yet record a destructive apply that remains available for visual audit.',
    sourceApplyWorkReportExists && !nonRevertedApplyRecorded,
  ),
  check(
    'visual-audit-executed-after-apply',
    visualAuditReady,
    [artifact('visual-audit-run.json')],
    'Visual audit was executed for the current run after source apply.',
    'Current run does not yet include executed visual audit evidence after non-reverted source apply.',
  ),
  check(
    'score-movement-recorded',
    scoreMovementReady,
    [artifact('score-delta-summary.json'), artifact('score-delta-comparison.json')],
    'Score delta summary and comparison are source-applied and interpretable.',
    'Current run does not yet include source-applied score movement artifacts.',
  ),
  check(
    'validation-result-recorded',
    validationReady,
    [artifact('validation-result.json')],
    'Validation result exists for the current run.',
    'Current run does not yet include a validation-result artifact for post-apply visual validation.',
  ),
  check(
    'bridge-evidence-present',
    bridgeReady,
    [artifact('post-apply-validation-bridge-smoke.json')],
    'Bridge evidence exists for current UI/source execution linkage.',
    'Bridge evidence is missing.',
  ),
  check(
    'current-source-apply-approval-decision-ready',
    currentApprovalDecisionReady,
    [artifact('current-source-apply-approval-decision-packet.json')],
    currentApprovalDecisionPacket?.packetStatus === 'post-apply-complete'
      ? 'Current-run source apply approval decision packet records completed post-apply evidence.'
      : 'Current-run source apply approval decision packet is ready for manual coordinator review.',
    'Current run does not yet have a non-mutating source apply approval decision packet.',
  ),
  check(
    'current-source-apply-approval-decision-validation-passed',
    currentApprovalDecisionValidationReady,
    [artifact('current-source-apply-approval-decision-validation-report.json')],
    'Current-run source apply approval decision artifacts validate and remain non-mutating.',
    'Current-run source apply approval decision validation is missing or failing.',
  ),
  check(
    'post-approval-execution-plan-validation-passed',
    postApprovalPlanValidationReady,
    [artifact('post-approval-execution-plan-validation-report.json')],
    'Post-approval execution plan is scoped to this run, keeps destructive source apply blocked before approval, and remains non-mutating.',
    'Post-approval execution plan validation is missing or failing.',
  ),
];

const missingArtifacts = [
  ['source-apply-work-packets.json', sourceApplyWorkPacketsExists],
  ['source-apply-approval.json', sourceApplyApprovalExists],
  ['source-apply-work-report.json', sourceApplyWorkReportExists],
  ['visual-audit-run.json', visualAuditRunExists],
  ['score-delta-summary.json', scoreDeltaSummaryExists],
  ['score-delta-comparison.json', scoreDeltaComparisonExists],
  ['validation-result.json', validationResultExists],
  ['current-source-apply-approval-decision-packet.json', currentApprovalDecisionExists],
  [
    'current-source-apply-approval-decision-validation-report.json',
    currentApprovalDecisionValidationExists,
  ],
  ['post-approval-execution-plan-validation-report.json', postApprovalPlanValidationExists],
]
  .filter(([, present]) => !present)
  .map(([filename]) => artifact(filename));

const readyCommands = [
  'npm --workspace @collab/tool-design-editor run audit -- figma-settings-plan-completion -- 2026-07-11-figma-settings-evidence-discovery',
  'npm --workspace @collab/tool-design-editor run audit -- post-apply-visual-validation-readiness -- 2026-07-11-figma-settings-evidence-discovery',
  `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-current-source-apply-approval-decision -- ${runId} --decision approve-apply --with-proposal`,
  `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- validate-current-source-apply-approval-decision -- ${runId}`,
  `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-post-approval-plan -- ${runId}`,
  `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- validate-post-approval-plan -- ${runId}`,
  'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
];

const blockedCommands = [
  {
    command: `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work -- ${runId} --apply --confirm-source-apply-work`,
    reason:
      'Destructive source apply must wait until source apply work packets and an approved apply-mode source approval packet exist for this run.',
    requires: [artifact('source-apply-work-packets.json'), artifact('source-apply-approval.json')],
  },
  {
    command: `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- run-visual-audit -- ${runId}`,
    reason:
      'Visual audit must run after a non-reverted approved source apply is recorded for this run.',
    requires: [artifact('source-apply-work-report.json')],
  },
  {
    command: `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-score-comparison -- ${runId}`,
    reason:
      'Score comparison is meaningful only after a source-applied score delta summary exists for this run.',
    requires: [artifact('score-delta-summary.json'), artifact('score-delta-baseline.json')],
  },
].filter(command => command.requires.some(required => missingArtifacts.includes(required)));
for (const command of [
  {
    command: `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work -- ${runId} --apply --confirm-source-apply-work`,
    reason:
      'Destructive source apply is still blocked because the current source approval packet is not approved for apply mode.',
    requires: [artifact('source-apply-approval.json')],
    include: sourcePacketsReady && sourceApplyApprovalExists && !approvalReady,
  },
  {
    command: `npm --workspace @collab/tool-agent-runtime-observer run design-editor -- run-visual-audit -- ${runId}`,
    reason:
      'Visual audit must wait for a destructive apply report, not a dry-run or pending-approval report.',
    requires: [artifact('source-apply-work-report.json')],
    include: sourceApplyWorkReportExists && !nonRevertedApplyRecorded,
  },
]) {
  if (command.include) {
    blockedCommands.push({
      command: command.command,
      reason: command.reason,
      requires: command.requires,
    });
  }
}

const nextActions = [
  {
    id: 'create-current-run-source-apply-work-inputs',
    owner: 'design-editor-coordinator + mcp-contract-agent',
    summary:
      'Promote accepted Figma settings preview/source candidates into current-run source apply work packets and a coordinator-reviewed source approval decision.',
    produces: [artifact('source-apply-work-packets.json'), artifact('source-apply-approval.json')],
  },
  {
    id: 'validate-current-run-source-apply-approval-decision',
    owner: 'validation-agent',
    summary:
      'Validate current-run source apply approval decision, proposal, and dry-run approval update artifacts before approval metadata is applied.',
    produces: [artifact('current-source-apply-approval-decision-validation-report.json')],
  },
  {
    id: 'validate-post-approval-execution-plan',
    owner: 'validation-agent',
    summary:
      'Validate that the post-approval runbook is scoped to the current run, remains non-mutating, and keeps destructive source apply blocked until approval.',
    produces: [artifact('post-approval-execution-plan-validation-report.json')],
  },
  {
    id: 'coordinator-approve-current-run-source-apply',
    owner: 'design-editor-coordinator',
    summary:
      'Review the generated current-run source apply work packet and explicitly approve apply mode if the operation values, write scope, and revert expectations are acceptable.',
    produces: [artifact('source-apply-approval.json')],
  },
  {
    id: 'execute-non-reverted-approved-apply',
    owner: 'design-editor-coordinator',
    summary:
      'Run the bounded source apply command only after approval, and keep the applied state long enough to capture visual audit and score movement.',
    produces: [artifact('source-apply-work-report.json')],
  },
  {
    id: 'capture-post-apply-visual-evidence',
    owner: 'validation-agent',
    summary:
      'Run visual audit, export score delta summary/comparison, and write the post-apply validation result for this Figma settings run.',
    produces: [
      artifact('visual-audit-run.json'),
      artifact('score-delta-summary.json'),
      artifact('score-delta-comparison.json'),
      artifact('validation-result.json'),
    ],
  },
].filter(
  action =>
    (action.id === 'create-current-run-source-apply-work-inputs' &&
      (!sourceApplyWorkPacketsExists || !sourceApplyApprovalExists)) ||
    (action.id === 'coordinator-approve-current-run-source-apply' &&
      sourceApplyWorkPacketsExists &&
      sourceApplyApprovalExists &&
      currentApprovalDecisionValidationReady &&
      !approvalReady) ||
    (action.id === 'validate-current-run-source-apply-approval-decision' &&
      currentApprovalDecisionExists &&
      !currentApprovalDecisionValidationReady) ||
    (action.id === 'validate-post-approval-execution-plan' &&
      currentApprovalDecisionValidationReady &&
      !postApprovalPlanValidationReady) ||
    action.produces.some(produced => missingArtifacts.includes(produced)) ||
    (action.id === 'execute-non-reverted-approved-apply' &&
      sourceApplyWorkReportExists &&
      !nonRevertedApplyRecorded),
);

const ready = checks.every(item => item.status === 'pass');
const blocked = checks.some(item => item.status === 'blocked');

const report = {
  schemaVersion: 'post-apply-visual-validation-readiness/v1',
  id: `post-apply-visual-validation-readiness-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  status: ready ? 'ready' : blocked ? 'blocked' : 'not-ready',
  planPath,
  checks,
  missingArtifacts,
  readyCommands,
  blockedCommands,
  nextActions,
  assertions: {
    readinessDoesNotWriteSource: true,
    destructiveApplyBlockedUntilApprovalArtifactsExist: !approvalReady || !sourcePacketsReady,
    visualAuditRequiresNonRevertedApply: !nonRevertedApplyRecorded,
    postApprovalPlanValidationRequired: true,
    dynamicDataPolicyRequired: true,
    currentRunCompletionStillPartial: completionAudit?.status === 'partial',
  },
  notes: [
    'This readiness audit is intentionally read-only and does not mutate source, queue, approval, or visual audit artifacts.',
    'It exists to make the remaining completion-audit gap executable in the next loop without weakening the source apply gate.',
    'A live post-apply visual audit should not be claimed from the bridge smoke alone; it requires current-run non-reverted source apply evidence.',
  ],
};

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));

console.log(
  JSON.stringify(
    {
      outputJsonPath,
      outputMdPath,
      status: report.status,
      missingArtifacts: report.missingArtifacts.length,
      nextActions: report.nextActions.map(action => action.id),
    },
    null,
    2,
  ),
);
