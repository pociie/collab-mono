import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const pilotRunId = '2026-07-09-module-priority-preview-scaffold';
const runsRoot = path.join(repoRoot, 'resources/artifacts/design-editor/runs');
const evidenceRunDir = path.join(runsRoot, evidenceRunId);
const pilotRunDir = path.join(runsRoot, pilotRunId);
const reportPath = path.join(evidenceRunDir, 'post-apply-validation-bridge-smoke.json');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

await mkdir(evidenceRunDir, { recursive: true });

const [
  sourceExecution,
  dedicatedControlsSmoke,
  shellSmoke,
  previewHostSmoke,
  capabilityMatrix,
  visualAuditRun,
  scoreDeltaSummary,
  scoreDeltaComparison,
] = await Promise.all([
  readJson(path.join(evidenceRunDir, 'source-apply-work-execution-smoke.json')),
  readJson(path.join(evidenceRunDir, 'figma-settings-dedicated-controls-smoke.json')),
  readJson(path.join(evidenceRunDir, 'tools-design-editor-shell-smoke.json')),
  readJson(path.join(evidenceRunDir, 'tools-design-editor-preview-host-smoke.json')),
  readJson(path.join(evidenceRunDir, 'property-adapter-capability-matrix.json')),
  readJson(path.join(pilotRunDir, 'visual-audit-run.json')),
  readJson(path.join(pilotRunDir, 'score-delta-summary.json')),
  readJson(path.join(pilotRunDir, 'score-delta-comparison.json')),
]);

assert(
  sourceExecution.schemaVersion === 'design-editor/source-apply-work-execution-smoke/v1',
  'Source execution smoke schema mismatch.',
);
assert(
  sourceExecution.status === 'pass',
  'Source execution smoke must pass before post-apply validation bridge.',
);
assert(
  sourceExecution.result?.packetCount >= 2,
  'Source execution smoke must cover multiple packets.',
);
assert(
  sourceExecution.result?.tokenPathPreservedInApplyReport === true,
  'Source execution smoke must preserve tokenPath in apply report.',
);
assert(
  sourceExecution.result?.tokenPathPreservedInRevertReport === true,
  'Source execution smoke must preserve tokenPath in revert report.',
);
assert(
  sourceExecution.result?.applicationSourceRestored === true,
  'Source execution smoke must restore application source.',
);
assert(
  sourceExecution.result?.dynamicDataPreserved === true,
  'Source execution smoke must preserve dynamic data policy.',
);

assert(
  dedicatedControlsSmoke.schemaVersion ===
    'design-editor/figma-settings-dedicated-controls-smoke/v1',
  'Dedicated controls smoke schema mismatch.',
);
assert(
  dedicatedControlsSmoke.status === 'pass',
  'Dedicated controls smoke must pass before post-apply validation bridge.',
);
assert(
  dedicatedControlsSmoke.result?.designSettingsVisible === true,
  'Dedicated controls smoke must prove Design settings are visible.',
);
assert(
  dedicatedControlsSmoke.result?.sourceInternalsHidden === true,
  'Dedicated controls smoke must prove source internals are hidden.',
);
assert(
  dedicatedControlsSmoke.result?.rawIdsHidden === true,
  'Dedicated controls smoke must prove raw ids are hidden.',
);
assert(
  dedicatedControlsSmoke.result?.lockRatioVisible === true,
  'Dedicated controls smoke must prove lock ratio control is visible.',
);
assert(
  dedicatedControlsSmoke.result?.typographyControlsVisible === true,
  'Dedicated controls smoke must prove typography controls are visible.',
);
assert(
  dedicatedControlsSmoke.result?.componentPropertiesVisible === true,
  'Dedicated controls smoke must prove component properties controls are visible.',
);
assert(
  dedicatedControlsSmoke.result?.strokePreviewApplied?.maxHeight === '640px',
  'Dedicated controls smoke must prove max height preview was applied.',
);
assert(
  dedicatedControlsSmoke.result?.strokePreviewApplied?.fontFamilyVariable,
  'Dedicated controls smoke must prove typography preview was applied.',
);

assert(
  shellSmoke.schemaVersion === 'tools-design-editor-shell-smoke/v1',
  'Tool shell smoke schema mismatch.',
);
assert(
  shellSmoke.status === 'pass',
  'Tool shell smoke must pass before post-apply validation bridge.',
);
assert(
  shellSmoke.result?.anatomyPanelHidden === true,
  'Tool shell smoke must prove anatomy panel copy is hidden.',
);
assert(
  shellSmoke.result?.editableModelHidden === true,
  'Tool shell smoke must prove editable model copy is hidden.',
);
assert(
  shellSmoke.result?.diagnosticsHidden === true,
  'Tool shell smoke must prove diagnostics copy is hidden by default.',
);
assert(
  shellSmoke.result?.mcpAdapterHidden === true,
  'Tool shell smoke must prove MCP adapter copy is hidden by default.',
);
assert(
  shellSmoke.result?.sourceMappingInternalsHidden === true,
  'Tool shell smoke must prove source mapping internals are hidden.',
);
assert(
  shellSmoke.result?.rawIdLabelsHidden === true,
  'Tool shell smoke must prove raw id labels are hidden.',
);
assert(
  shellSmoke.result?.sourcePlanDiagnosticsHidden === true,
  'Tool shell smoke must prove source plan diagnostics are hidden by default.',
);

assert(
  previewHostSmoke.schemaVersion === 'tools-design-editor-preview-host-smoke/v1',
  'Preview host smoke schema mismatch.',
);
assert(
  previewHostSmoke.status === 'pass',
  'Preview host smoke must pass before post-apply validation bridge.',
);
assert(
  previewHostSmoke.result?.internalPanelsHidden === true,
  'Preview host smoke must prove internal panels are hidden.',
);
assert(
  previewHostSmoke.result?.rawIdLabelsHidden === true,
  'Preview host smoke must prove raw id labels are hidden.',
);

const typographyCapability = capabilityMatrix.capabilityMatrix?.find(
  entry => entry.section === 'typography',
);
const componentPropertyCapability = capabilityMatrix.capabilityMatrix?.find(
  entry => entry.section === 'component-properties',
);
assert(
  capabilityMatrix.sourceApplyBoundary,
  'Capability matrix must describe source apply boundary.',
);
assert(
  typographyCapability?.gaps?.length === 0,
  'Typography capability matrix must have no remaining gaps for this run.',
);
assert(
  componentPropertyCapability?.sourceMapping === 'blocked-component-prop-candidate',
  'Component properties must remain blocked source candidates.',
);

assert(visualAuditRun.schemaVersion === 'visual-audit-run/v1', 'Visual audit run schema mismatch.');
assert(visualAuditRun.status === 'pass', 'Visual audit run must pass.');
assert(visualAuditRun.failedCheckCount === 0, 'Visual audit run must have no failed checks.');

assert(
  scoreDeltaSummary.schemaVersion === 'score-delta-summary/v1',
  'Score delta summary schema mismatch.',
);
assert(
  scoreDeltaSummary.status === 'source-applied',
  'Score delta summary must represent a source-applied state.',
);
assert(
  scoreDeltaComparison.schemaVersion === 'score-delta-comparison/v1',
  'Score delta comparison schema mismatch.',
);
assert(
  scoreDeltaComparison.sourceApplyStatus === 'source-applied',
  'Score delta comparison must reference source-applied state.',
);
assert(
  ['improved', 'regressed', 'unchanged', 'mixed'].includes(scoreDeltaComparison.status),
  'Score delta comparison must be interpretable after source apply.',
);

const report = {
  schemaVersion: 'design-editor/post-apply-validation-bridge-smoke/v1',
  id: `post-apply-validation-bridge-smoke-${evidenceRunId}`,
  runId: evidenceRunId,
  status: 'pass',
  generatedAt: new Date().toISOString(),
  sourceExecution: {
    runId: sourceExecution.runId,
    packetCount: sourceExecution.result.packetCount,
    operationCount: sourceExecution.result.operationCount,
    tokenPath: sourceExecution.result.tokenPath,
    tokenPathPreservedInApplyReport: sourceExecution.result.tokenPathPreservedInApplyReport,
    tokenPathPreservedInRevertReport: sourceExecution.result.tokenPathPreservedInRevertReport,
    applicationSourceRestored: sourceExecution.result.applicationSourceRestored,
    dynamicDataPreserved: sourceExecution.result.dynamicDataPreserved,
  },
  currentPreviewEvidence: {
    runId: dedicatedControlsSmoke.runId,
    url: dedicatedControlsSmoke.url,
    designSettingsVisible: dedicatedControlsSmoke.result.designSettingsVisible,
    sourceInternalsHidden: dedicatedControlsSmoke.result.sourceInternalsHidden,
    rawIdsHidden: dedicatedControlsSmoke.result.rawIdsHidden,
    lockRatioVisible: dedicatedControlsSmoke.result.lockRatioVisible,
    typographyControlsVisible: dedicatedControlsSmoke.result.typographyControlsVisible,
    componentPropertiesVisible: dedicatedControlsSmoke.result.componentPropertiesVisible,
    widthPreview: dedicatedControlsSmoke.result.strokePreviewApplied.width,
    maxHeightPreview: dedicatedControlsSmoke.result.strokePreviewApplied.maxHeight,
    fontFamilyPreview: dedicatedControlsSmoke.result.strokePreviewApplied.fontFamilyVariable,
    paragraphSpacingPreview: dedicatedControlsSmoke.result.strokePreviewApplied.paragraphSpacing,
    componentDensityPreview: dedicatedControlsSmoke.result.componentPropertyPreviewApplied.density,
  },
  currentUiExposureEvidence: {
    shellRunId: shellSmoke.runId,
    previewHostRunId: previewHostSmoke.runId,
    anatomyPanelHidden: shellSmoke.result.anatomyPanelHidden,
    editableModelHidden: shellSmoke.result.editableModelHidden,
    diagnosticsHidden: shellSmoke.result.diagnosticsHidden,
    mcpAdapterHidden: shellSmoke.result.mcpAdapterHidden,
    sourceMappingInternalsHidden: shellSmoke.result.sourceMappingInternalsHidden,
    shellRawIdLabelsHidden: shellSmoke.result.rawIdLabelsHidden,
    sourcePlanDiagnosticsHidden: shellSmoke.result.sourcePlanDiagnosticsHidden,
    previewHostInternalPanelsHidden: previewHostSmoke.result.internalPanelsHidden,
    previewHostRawIdLabelsHidden: previewHostSmoke.result.rawIdLabelsHidden,
  },
  capabilityBoundary: {
    sourceApplyBoundary: capabilityMatrix.sourceApplyBoundary,
    typographyGaps: typographyCapability.gaps,
    componentPropertiesSourceMapping: componentPropertyCapability.sourceMapping,
    guardrailLevels: capabilityMatrix.sourceGuardrails.levels,
    validatorCoverage: capabilityMatrix.sourceGuardrails.validatorCoverage,
  },
  visualValidation: {
    pilotRunId,
    visualAuditStatus: visualAuditRun.status,
    visualAuditMode: visualAuditRun.mode,
    failedCheckCount: visualAuditRun.failedCheckCount,
    scoreDeltaStatus: scoreDeltaSummary.status,
    scoreComparisonStatus: scoreDeltaComparison.status,
    averageMaskedVisualSimilarityDelta: scoreDeltaComparison.averageMaskedVisualSimilarityDelta,
    averageDiffPercentDelta: scoreDeltaComparison.averageDiffPercentDelta,
    comparedComponentCount: scoreDeltaComparison.componentDeltas.filter(
      delta => delta.status === 'compared',
    ).length,
  },
  assertions: {
    sourceExecutionPassed: true,
    multiPacketSourceApplyCovered: sourceExecution.result.packetCount >= 2,
    tokenProvenanceCovered:
      sourceExecution.result.tokenPathPreservedInApplyReport === true &&
      sourceExecution.result.tokenPathPreservedInRevertReport === true,
    applicationSourceRestored: sourceExecution.result.applicationSourceRestored === true,
    dynamicDataPreserved: sourceExecution.result.dynamicDataPreserved === true,
    currentDesignSettingsSmokePassed: dedicatedControlsSmoke.status === 'pass',
    currentPreviewControlsVisible:
      dedicatedControlsSmoke.result.designSettingsVisible === true &&
      dedicatedControlsSmoke.result.lockRatioVisible === true &&
      dedicatedControlsSmoke.result.typographyControlsVisible === true &&
      dedicatedControlsSmoke.result.componentPropertiesVisible === true,
    implementationMetadataHidden:
      dedicatedControlsSmoke.result.sourceInternalsHidden === true &&
      dedicatedControlsSmoke.result.rawIdsHidden === true &&
      shellSmoke.result.sourceMappingInternalsHidden === true &&
      shellSmoke.result.rawIdLabelsHidden === true &&
      previewHostSmoke.result.internalPanelsHidden === true &&
      previewHostSmoke.result.rawIdLabelsHidden === true,
    defaultDiagnosticsHidden:
      shellSmoke.result.diagnosticsHidden === true &&
      shellSmoke.result.sourcePlanDiagnosticsHidden === true,
    previewHostImplementationMetadataHidden:
      previewHostSmoke.result.internalPanelsHidden === true &&
      previewHostSmoke.result.rawIdLabelsHidden === true,
    typographyCapabilityCompleteForRun: typographyCapability.gaps.length === 0,
    componentPropertiesRemainApprovalGated:
      componentPropertyCapability.sourceMapping === 'blocked-component-prop-candidate',
    visualAuditPassed: visualAuditRun.status === 'pass' && visualAuditRun.failedCheckCount === 0,
    scoreDeltaInterpretableAfterApply:
      scoreDeltaSummary.status === 'source-applied' &&
      scoreDeltaComparison.sourceApplyStatus === 'source-applied',
  },
  notes: [
    'This bridge intentionally separates source execution proof from visual score proof.',
    'The current preview proof comes from the active evidence run dedicated controls smoke, shell smoke, preview-host smoke, and capability matrix.',
    'The source execution proof comes from the current evidence run and uses a temporary apply/revert smoke that restores application source.',
    'The visual validation proof comes from the pilot run artifacts that already record executed visual audit and source-applied score comparison.',
    'A future live post-apply validation packet can run visual audit directly after a non-reverted approved source apply.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`post apply validation bridge smoke exported: ${path.relative(repoRoot, reportPath)}`);
