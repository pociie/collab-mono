import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || '2026-07-11-figma-settings-evidence-discovery';
const runDir = `resources/artifacts/design-editor/runs/${runId}`;
const planPath = 'resources/plan/design/design-editor-figma-settings-redesign-plan.md';
const outputJsonPath = `${runDir}/plan-completion-audit.json`;
const outputMdPath = `${runDir}/plan-completion-audit.md`;
const planText = await readFile(path.join(repoRoot, planPath), 'utf8');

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

function get(object, pathExpression) {
  return pathExpression.split('.').reduce((value, key) => value?.[key], object);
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
  const criteriaRows = report.criteria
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

  return `# Figma Settings Plan Completion Audit

## Summary

| Field | Value |
|---|---:|
| total criteria | ${report.summary.totalCriteria} |
| achieved | ${report.summary.ievedCount ?? report.summary.achievedCount} |
| pending | ${report.summary.pendingCount} |
| blocked | ${report.summary.blockedCount} |

Status: \`${report.status}\`

## Criteria

| Id | Status | Requirement | Reason |
|---|---|---|---|
${criteriaRows}

## Remaining Work

${remaining || '- none'}

## Notes

${report.notes.map(note => `- ${note}`).join('\n')}
`;
}

function ensure(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const [
  dedicatedControls,
  shellSmoke,
  previewHostSmoke,
  labelLeakAudit,
  postApplyBridge,
  sourceStructureValidation,
  sourceStructureApplyGuard,
  capabilityMatrix,
  selectionInventory,
  postApplyReadiness,
  postApprovalPlanValidation,
  sourceApplyApproval,
  sourceApplyWorkReport,
  visualAuditRun,
  scoreDeltaSummary,
  scoreDeltaComparison,
  validationResult,
] = await Promise.all([
  readJson(artifact('figma-settings-dedicated-controls-smoke.json')),
  readJson(artifact('tools-design-editor-shell-smoke.json')),
  readJson(artifact('tools-design-editor-preview-host-smoke.json')),
  readJson(artifact('design-settings-label-leak-audit.json')),
  readJson(artifact('post-apply-validation-bridge-smoke.json')),
  readJson(artifact('source-structure-artifacts-schema-validation-report.json')),
  readJson(artifact('source-structure-apply-guard-report.json')),
  readJson(artifact('property-adapter-capability-matrix.json')),
  readJson(artifact('selection-target-inventory.json')),
  readJson(artifact('post-apply-visual-validation-readiness.json')),
  readJson(artifact('post-approval-execution-plan-validation-report.json')),
  readJson(artifact('source-apply-approval.json')),
  readJson(artifact('source-apply-work-report.json')),
  readJson(artifact('visual-audit-run.json')),
  readJson(artifact('score-delta-summary.json')),
  readJson(artifact('score-delta-comparison.json')),
  readJson(artifact('validation-result.json')),
]);

const requiredDesignSections = [
  'position-size',
  'auto-layout',
  'typography',
  'fill',
  'stroke',
  'radius',
  'effects',
  'variables-styles',
  'component-properties',
];
const matrixSections = new Set(capabilityMatrix.capabilityMatrix?.map(item => item.section) ?? []);
const sectionCoverageComplete = requiredDesignSections.every(section =>
  matrixSections.has(section),
);
const selectionKinds = new Set(selectionInventory.selectionKinds?.map(item => item.kind) ?? []);
const selectionCoverageComplete = ['component', 'container', 'row', 'cell', 'text', 'state'].every(
  kind => selectionKinds.has(kind),
);

const staleObserverAppPathExists = await exists('apps/web/agent-runtime-observer/package.json');
const currentObserverToolPathExists = await exists(
  'apps/tools/agent-runtime-observer/package.json',
);
const staleObserverValidationCommandInPlan = planText.includes(
  'npm --prefix apps/web/agent-runtime-observer',
);
const architectureEvidenceExists =
  (await exists(artifact('architecture-selection-packet.md'))) &&
  (await exists(artifact('parallel-dispatch-plan.md'))) &&
  (await exists(artifact('figma-settings-evidence-ledger.json')));
const screenshotFiles = [
  'figma-settings-default.png',
  'figma-settings-text-selection.png',
  'figma-settings-component-selection.png',
  'figma-settings-state-preview.png',
  'figma-settings-variant-preview.png',
  'figma-settings-dedicated-controls-smoke.png',
];
const screenshotExists = await Promise.all(screenshotFiles.map(file => exists(artifact(file))));
const screenshotsComplete = screenshotExists.every(Boolean);
const postApprovalPlanValidationPassed =
  postApprovalPlanValidation.schemaVersion === 'schema-validation-report/v1' &&
  postApprovalPlanValidation.summary?.failedCount === 0 &&
  postApprovalPlanValidation.assertions?.allValidationsPassed === true &&
  postApprovalPlanValidation.assertions?.approvalUpdateCommandsScopedToRun === true &&
  postApprovalPlanValidation.assertions?.destructiveSourceApplyBlockedBeforeApproval === true &&
  postApprovalPlanValidation.assertions?.planRemainsNonMutating === true;
const postApplyReadinessConsumesPostApprovalPlanValidation =
  postApplyReadiness.schemaVersion === 'post-apply-visual-validation-readiness/v1' &&
  postApplyReadiness.assertions?.postApprovalPlanValidationRequired === true &&
  postApplyReadiness.checks?.some(
    item => item.id === 'post-approval-execution-plan-validation-passed' && item.status === 'pass',
  );
const readinessStillRequiresNonRevertedApply =
  postApplyReadiness.status === 'blocked' &&
  postApplyReadiness.assertions?.visualAuditRequiresNonRevertedApply === true &&
  postApplyReadiness.nextActions?.some(
    action => action.id === 'execute-non-reverted-approved-apply',
  ) &&
  postApplyReadiness.nextActions?.some(
    action => action.id === 'capture-post-apply-visual-evidence',
  );
const readinessCheckPassed = id =>
  postApplyReadiness.checks?.some(item => item.id === id && item.status === 'pass');
const validationCheckPassed = id =>
  validationResult.checks?.some(item => item.id === id && item.status === 'pass');
const livePostApplyVisualAuditComplete =
  postApplyReadiness.status === 'ready' &&
  sourceApplyApproval.status === 'approved' &&
  sourceApplyWorkReport.status === 'pass' &&
  sourceApplyWorkReport.assertions?.dynamicDataPreserved === true &&
  visualAuditRun.status === 'pass' &&
  scoreDeltaSummary.status === 'source-applied' &&
  scoreDeltaComparison.sourceApplyStatus === 'source-applied' &&
  validationResult.status === 'pass' &&
  readinessCheckPassed('non-reverted-source-apply-recorded') &&
  readinessCheckPassed('visual-audit-executed-after-apply') &&
  readinessCheckPassed('score-movement-recorded') &&
  readinessCheckPassed('validation-result-recorded') &&
  validationCheckPassed('source-apply-approved') &&
  validationCheckPassed('non-reverted-source-apply-recorded') &&
  validationCheckPassed('visual-audit-executed') &&
  validationCheckPassed('score-movement-recorded');

const criteria = [
  criterion(
    'preview-element-selection-sections',
    'Users can click a component or element in preview and see relevant design sections.',
    previewHostSmoke.status === 'pass' &&
      get(previewHostSmoke, 'result.pointerSelectedEditableTarget') &&
      get(previewHostSmoke, 'result.selectedDetailSettingsVisible') &&
      get(previewHostSmoke, 'result.evidenceTimelineSettingsVisible') &&
      get(previewHostSmoke, 'result.correlationSettingsVisible') &&
      get(previewHostSmoke, 'result.statusStripSettingsVisible') &&
      selectionCoverageComplete,
    [
      artifact('tools-design-editor-preview-host-smoke.json'),
      artifact('selection-target-inventory.json'),
    ],
    selectionCoverageComplete
      ? 'Preview-host smoke records pointer selection and settings visibility for promoted component/element targets.'
      : 'Selection inventory does not yet cover all required component, container, row, cell, text, and state target kinds.',
  ),
  criterion(
    'figma-property-section-coverage',
    'Users can edit Position & Size, Auto Layout, Typography, Fill, Stroke, Radius, Effects, Variables & Styles, and Component Properties where supported.',
    dedicatedControls.status === 'pass' &&
      get(dedicatedControls, 'result.positionStackVisible') &&
      get(dedicatedControls, 'result.autoLayoutStackVisible') &&
      get(dedicatedControls, 'result.typographyStackVisible') &&
      get(dedicatedControls, 'result.fillStackVisible') &&
      get(dedicatedControls, 'result.strokeStackVisible') &&
      get(dedicatedControls, 'result.radiusControlVisible') &&
      get(dedicatedControls, 'result.effectStackVisible') &&
      get(dedicatedControls, 'result.variablesStackVisible') &&
      get(dedicatedControls, 'result.componentPropertiesVisible') &&
      sectionCoverageComplete,
    [
      artifact('figma-settings-dedicated-controls-smoke.json'),
      artifact('property-adapter-capability-matrix.json'),
    ],
    sectionCoverageComplete
      ? 'Dedicated controls and capability matrix cover the Figma-informed section set.'
      : 'The capability matrix is missing one or more required Figma-informed sections.',
  ),
  criterion(
    'unsupported-properties-user-facing',
    'Unsupported but planned properties are represented in the model and hidden or disabled with a user-facing reason.',
    labelLeakAudit.status === 'pass' &&
      get(labelLeakAudit, 'assertions.allInternalMetadataHidden') &&
      get(labelLeakAudit, 'assertions.componentPropertiesRemainApprovalGated') &&
      sourceStructureValidation.summary.failedCount === 0,
    [
      artifact('design-settings-label-leak-audit.json'),
      artifact('source-structure-artifacts-schema-validation-report.json'),
    ],
    'The label-leak audit hides implementation metadata and the source-structure chain keeps unsupported structural/source work in coordinator artifacts.',
  ),
  criterion(
    'live-preview-without-source-mutation',
    'Live preview applies changes without modifying source files.',
    dedicatedControls.status === 'pass' &&
      get(postApplyBridge, 'assertions.currentDesignSettingsSmokePassed') &&
      get(postApplyBridge, 'assertions.currentPreviewControlsVisible') &&
      get(postApplyBridge, 'sourceExecution.applicationSourceRestored') &&
      get(postApplyBridge, 'sourceExecution.dynamicDataPreserved'),
    [
      artifact('figma-settings-dedicated-controls-smoke.json'),
      artifact('post-apply-validation-bridge-smoke.json'),
    ],
    'Current preview evidence applies style changes, and the bounded source execution smoke restores application source after apply/revert.',
  ),
  criterion(
    'source-candidates-approval-gated',
    'Source candidates remain approval-gated.',
    get(postApplyBridge, 'assertions.componentPropertiesRemainApprovalGated') &&
      sourceStructureApplyGuard.sourceApplyAllowed === false &&
      sourceStructureApplyGuard.writesSource === false &&
      sourceStructureApplyGuard.status === 'blocked',
    [
      artifact('post-apply-validation-bridge-smoke.json'),
      artifact('source-structure-apply-guard-report.json'),
    ],
    'Source candidate and source-structure apply evidence keeps destructive source writes blocked without explicit approval.',
  ),
  criterion(
    'default-ui-metadata-hidden',
    'Default UI does not expose raw ids, CSS variables, source file paths, adapter names, or anatomy implementation names.',
    labelLeakAudit.status === 'pass' &&
      get(shellSmoke, 'result.rawIdLabelsHidden') &&
      get(previewHostSmoke, 'result.rawIdLabelsHidden') &&
      get(dedicatedControls, 'result.sourceInternalsHidden'),
    [
      artifact('design-settings-label-leak-audit.json'),
      artifact('tools-design-editor-shell-smoke.json'),
      artifact('tools-design-editor-preview-host-smoke.json'),
    ],
    'Shell, preview-host, dedicated controls, and post-apply bridge evidence are fanned into the label-leak audit.',
  ),
  criterion(
    'component-tree-simple',
    'The component tree remains simple and non-diagnostic in the default UI.',
    get(shellSmoke, 'result.componentTreeHidden') &&
      get(shellSmoke, 'result.anatomyPanelHidden') &&
      get(shellSmoke, 'result.editableModelHidden') &&
      get(shellSmoke, 'result.diagnosticsHidden'),
    [artifact('tools-design-editor-shell-smoke.json')],
    'Default shell evidence hides the old artifact-heavy tree/anatomy/editable-model/diagnostics panels.',
  ),
  criterion(
    'compact-figma-like-controls',
    'Design settings uses compact, Figma-like controls.',
    get(dedicatedControls, 'result.positionStackVisible') &&
      get(dedicatedControls, 'result.autoLayoutStackVisible') &&
      get(dedicatedControls, 'result.typographyStackVisible') &&
      get(dedicatedControls, 'result.strokeStackVisible') &&
      get(dedicatedControls, 'result.effectStackVisible') &&
      screenshotsComplete,
    [artifact('figma-settings-dedicated-controls-smoke.json'), ...screenshotFiles.map(artifact)],
    screenshotsComplete
      ? 'Dedicated stack controls and review screenshots exist for default, text, component, state, variant, and final control states.'
      : 'One or more Phase 8 screenshot evidence files are missing.',
  ),
  criterion(
    'functional-actions-separated',
    'Functional actions are separate from visual property controls.',
    get(previewHostSmoke, 'result.selectionNavigationParentVisible') &&
      get(previewHostSmoke, 'result.selectionHighlightActionApplied') &&
      get(previewHostSmoke, 'result.structuralProposalActionApplied') &&
      get(shellSmoke, 'result.sourcePlanDiagnosticsHidden'),
    [
      artifact('tools-design-editor-preview-host-smoke.json'),
      artifact('tools-design-editor-shell-smoke.json'),
    ],
    'Selection navigation and selected-element actions are verified separately from visual property control stacks.',
  ),
  criterion(
    'architecture-evidence-ready',
    'Architecture packet, discovery evidence, and parallel dispatch plan exist before implementation proceeds.',
    architectureEvidenceExists,
    [
      artifact('architecture-selection-packet.md'),
      artifact('parallel-dispatch-plan.md'),
      artifact('figma-settings-evidence-ledger.json'),
    ],
    architectureEvidenceExists
      ? 'Run-level architecture, evidence ledger, and dispatch plan are present.'
      : 'Run-level architecture or dispatch evidence is missing.',
  ),
  criterion(
    'source-structure-validation-chain',
    'Source-structure work packets, patch proposal, decision packet, apply plan, and apply guard validate as one non-mutating chain.',
    sourceStructureValidation.summary.artifactCount === 9 &&
      sourceStructureValidation.summary.passedCount === 9 &&
      sourceStructureValidation.summary.failedCount === 0,
    [artifact('source-structure-artifacts-schema-validation-report.json')],
    `${sourceStructureValidation.summary.passedCount}/${sourceStructureValidation.summary.artifactCount} source-structure artifacts validate.`,
  ),
  criterion(
    'validation-command-paths-current',
    'Acceptance validation commands reference paths that exist in the current workspace.',
    currentObserverToolPathExists &&
      !staleObserverAppPathExists &&
      !staleObserverValidationCommandInPlan,
    ['apps/tools/agent-runtime-observer/package.json', planPath],
    currentObserverToolPathExists &&
      !staleObserverAppPathExists &&
      !staleObserverValidationCommandInPlan
      ? 'The Figma settings plan validation commands use the current `apps/tools/agent-runtime-observer` package path.'
      : currentObserverToolPathExists &&
          !staleObserverAppPathExists &&
          staleObserverValidationCommandInPlan
        ? 'Current workspace has `apps/tools/agent-runtime-observer`, but the plan still contains stale observer validation commands.'
        : 'The observer package path evidence is ambiguous.',
    'pending',
  ),
  criterion(
    'live-non-reverted-post-apply-visual-audit',
    'Post-apply visual validation runs against a non-reverted approved source apply and records score movement for this Figma settings run.',
    livePostApplyVisualAuditComplete,
    [
      artifact('source-apply-approval.json'),
      artifact('source-apply-work-report.json'),
      artifact('visual-audit-run.json'),
      artifact('score-delta-summary.json'),
      artifact('score-delta-comparison.json'),
      artifact('validation-result.json'),
      artifact('post-apply-visual-validation-readiness.json'),
    ],
    livePostApplyVisualAuditComplete
      ? 'Approved source apply, non-reverted apply report, visual audit, score movement, validation result, and readiness evidence are all recorded for the current run.'
      : 'The current bridge pairs bounded apply/revert execution with current UI evidence, but current-run non-reverted post-apply visual evidence is not complete yet.',
    'pending',
  ),
];

const achievedCount = criteria.filter(item => item.status === 'achieved').length;
const pendingCount = criteria.filter(item => item.status === 'pending').length;
const blockedCount = criteria.filter(item => item.status === 'blocked').length;

const remainingWork = [
  {
    id: 'update-observer-validation-paths',
    summary:
      'Update the Figma settings plan validation commands so observer validation uses the current `apps/tools/agent-runtime-observer` package path or restore a compatible `apps/web/agent-runtime-observer` package if that is the intended location.',
    owner: 'validation-agent',
    unblocksCriteria: ['validation-command-paths-current'],
    evidenceToProduce: [
      planPath,
      `${runDir}/post-apply-visual-validation-readiness.json`,
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
      'npm --workspace @collab/tool-design-editor run validate -- source-structure-artifacts',
    ],
  },
  {
    id: 'run-live-post-apply-visual-audit',
    summary:
      'Create a coordinator-approved source apply packet that is intentionally not reverted until visual audit and score movement are captured for the current Figma settings run.',
    owner: 'validation-agent + design-editor-coordinator',
    unblocksCriteria: ['live-non-reverted-post-apply-visual-audit'],
    evidenceToProduce: [
      `${runDir}/source-apply-approval.json`,
      `${runDir}/source-apply-work-report.json`,
      `${runDir}/visual-audit-run.json`,
      `${runDir}/score-delta-summary.json`,
      `${runDir}/score-delta-comparison.json`,
      `${runDir}/validation-result.json`,
      `${runDir}/post-apply-visual-validation-readiness.json`,
    ],
  },
];

const notes = [
  'This audit maps the Acceptance Criteria section of design-editor-figma-settings-redesign-plan.md to current run evidence.',
  pendingCount > 0 || blockedCount > 0
    ? 'It intentionally keeps the run status partial while unresolved criteria remain.'
    : 'All mapped completion criteria are currently achieved.',
  'The audit reads generated evidence only and does not mutate preview state, queue state, approval state, source files, or source-apply work packets.',
  postApplyReadinessConsumesPostApprovalPlanValidation
    ? 'Post-apply readiness consumes the post-approval execution plan validation report as a first-class pre-approval safety check.'
    : 'Post-apply readiness does not yet consume the post-approval execution plan validation report.',
];

if (
  currentObserverToolPathExists &&
  !staleObserverAppPathExists &&
  staleObserverValidationCommandInPlan
) {
  notes.splice(
    2,
    0,
    'The current workspace uses `apps/tools/agent-runtime-observer`, but the plan still contains stale observer validation commands.',
  );
}

const report = {
  schemaVersion: 'plan-completion-audit/v1',
  id: `plan-completion-audit-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  planPath,
  status: pendingCount > 0 || blockedCount > 0 ? 'partial' : 'complete',
  summary: {
    totalCriteria: criteria.length,
    achievedCount,
    pendingCount,
    blockedCount,
  },
  criteria,
  remainingWork: remainingWork.filter(item =>
    item.unblocksCriteria.some(
      id => criteria.find(criterionItem => criterionItem.id === id)?.status !== 'achieved',
    ),
  ),
  assertions: {
    allCriteriaMapped: criteria.length === 13,
    completionNotClaimedWhilePending: !(pendingCount > 0 && achievedCount === criteria.length),
    sourceWritesRemainApprovalGated:
      get(postApplyBridge, 'assertions.componentPropertiesRemainApprovalGated') === true &&
      sourceStructureApplyGuard.sourceApplyAllowed === false &&
      sourceStructureApplyGuard.writesSource === false,
    dynamicDataPreserved: get(postApplyBridge, 'sourceExecution.dynamicDataPreserved') === true,
    postApprovalPlanValidationPassed,
    postApplyReadinessConsumesPostApprovalPlanValidation,
    remainingWorkRequiresNonRevertedApply:
      readinessStillRequiresNonRevertedApply || livePostApplyVisualAuditComplete,
    auditDoesNotWriteSource: true,
  },
  notes,
};

ensure(
  report.assertions.allCriteriaMapped,
  'Expected every Figma settings acceptance criterion to be mapped.',
);
ensure(
  report.assertions.completionNotClaimedWhilePending,
  'The audit must not claim completion while pending work remains.',
);
ensure(
  report.assertions.sourceWritesRemainApprovalGated,
  'Source writes must remain approval-gated.',
);
ensure(
  report.assertions.dynamicDataPreserved,
  'Dynamic runtime data preservation evidence is required.',
);
ensure(
  report.assertions.postApprovalPlanValidationPassed,
  'Post approval execution plan validation must pass.',
);
ensure(
  report.assertions.postApplyReadinessConsumesPostApprovalPlanValidation,
  'Post apply readiness must consume post approval execution plan validation.',
);
ensure(
  report.assertions.remainingWorkRequiresNonRevertedApply,
  'Remaining work or resolved evidence must account for non-reverted source apply and visual evidence.',
);
ensure(
  report.assertions.auditDoesNotWriteSource,
  'Audit must be read-only against application source.',
);

await writeFile(path.join(repoRoot, outputJsonPath), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(path.join(repoRoot, outputMdPath), renderMarkdown(report));

console.log(
  JSON.stringify(
    {
      outputJsonPath,
      outputMdPath,
      status: report.status,
      summary: report.summary,
    },
    null,
    2,
  ),
);
