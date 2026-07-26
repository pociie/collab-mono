import {
  EDITABLE_DESIGN_MODEL_VERSION,
  type EditableDesignNode,
} from '../../contracts/editableDesignModel';

export type ModulePriorityPreviewState = {
  density: 'target' | 'compact' | 'comfortable';
  minWidth: number;
  cellPadding: number;
  selectedTone: 'option-e' | 'strong' | 'quiet';
};

export type RuntimeStaticCorrelationPreviewState = {
  gridOpacity: number;
  pointScale: number;
  tooltipDensity: 'target' | 'compact' | 'comfortable';
  insightDensity: 'target' | 'compact' | 'comfortable';
};

export type SelectedModuleDetailPreviewState = {
  tabRhythm: 'target' | 'compact' | 'comfortable';
  factDensity: 'target' | 'compact' | 'comfortable';
  issueDensity: 'target' | 'compact' | 'comfortable';
};

export type EvidenceTimelinePreviewState = {
  rowDensity: 'target' | 'compact' | 'comfortable';
  markerSize: 'target' | 'small' | 'large';
  sourceWidth: number;
  summaryRhythm: 'target' | 'compact' | 'comfortable';
};

export type RuntimeRiskOverviewPreviewState = {
  cardDensity: 'target' | 'compact' | 'comfortable';
  valueScale: 'target' | 'small' | 'large';
  sparklineStyle: 'target' | 'quiet' | 'bold';
};

export type SystemStatusStripPreviewState = {
  stripDensity: 'target' | 'compact' | 'comfortable';
  itemMinWidth: number;
  progressStyle: 'target' | 'slim' | 'bold';
  alertChipDensity: 'target' | 'compact' | 'comfortable';
};

export type SourcePatchPlan = {
  schemaVersion: 'source-patch-plan/v1';
  id: string;
  nodeId: string;
  status: 'planned';
  acceptedPreview:
    | ModulePriorityPreviewState
    | RuntimeStaticCorrelationPreviewState
    | SelectedModuleDetailPreviewState
    | EvidenceTimelinePreviewState
    | RuntimeRiskOverviewPreviewState
    | SystemStatusStripPreviewState;
  writeScopes: string[];
  cssVariableOperations: Array<{
    variable: string;
    value: string;
    targetFile: string;
  }>;
  validationGates: string[];
  notes: string[];
};

const densityOperations: Record<ModulePriorityPreviewState['density'], Array<[string, string]>> = {
  target: [
    ['--module-table-row-height', '29px'],
    ['--module-table-header-font-size', '8px'],
    ['--module-table-body-font-size', '10px'],
  ],
  compact: [
    ['--module-table-row-height', '25px'],
    ['--module-table-header-font-size', '7.5px'],
    ['--module-table-body-font-size', '9px'],
  ],
  comfortable: [
    ['--module-table-row-height', '34px'],
    ['--module-table-header-font-size', '9px'],
    ['--module-table-body-font-size', '11px'],
  ],
};

const selectedToneOperations: Record<
  ModulePriorityPreviewState['selectedTone'],
  Array<[string, string]>
> = {
  'option-e': [
    ['--module-table-selected-row-bg', 'var(--module-table-selected-row-tone-option-bg)'],
    [
      '--module-table-selected-row-hover-bg',
      'var(--module-table-selected-row-tone-option-hover-bg)',
    ],
    [
      '--module-table-selected-row-border-color',
      'var(--module-table-selected-row-tone-option-border)',
    ],
  ],
  strong: [
    ['--module-table-selected-row-bg', 'var(--module-table-selected-row-tone-strong-bg)'],
    [
      '--module-table-selected-row-hover-bg',
      'var(--module-table-selected-row-tone-strong-hover-bg)',
    ],
    [
      '--module-table-selected-row-border-color',
      'var(--module-table-selected-row-tone-strong-border)',
    ],
  ],
  quiet: [
    ['--module-table-selected-row-bg', 'var(--module-table-selected-row-tone-quiet-bg)'],
    [
      '--module-table-selected-row-hover-bg',
      'var(--module-table-selected-row-tone-quiet-hover-bg)',
    ],
    [
      '--module-table-selected-row-border-color',
      'var(--module-table-selected-row-tone-quiet-border)',
    ],
  ],
};

export function createModulePrioritySourcePatchPlan(
  node: EditableDesignNode,
  acceptedPreview: ModulePriorityPreviewState,
): SourcePatchPlan {
  const targetFile = 'apps/tools/agent-runtime-observer/src/styles.css';
  const cssVariableOperations = [
    ...densityOperations[acceptedPreview.density],
    ['--module-table-min-width', `${acceptedPreview.minWidth}px`],
    ['--module-table-cell-padding-x', `${acceptedPreview.cellPadding}px`],
    ...selectedToneOperations[acceptedPreview.selectedTone],
  ].map(([variable, value]) => ({
    variable,
    value,
    targetFile,
  }));

  return {
    schemaVersion: 'source-patch-plan/v1',
    id: `source-plan-${node.id}`,
    nodeId: node.id,
    status: 'planned',
    acceptedPreview,
    writeScopes: node.writeScopes,
    cssVariableOperations,
    validationGates: node.validationGates,
    notes: [
      `Generated from ${EDITABLE_DESIGN_MODEL_VERSION}.`,
      'This plan is a preview-to-source bridge only; applying the patch still requires an explicit source edit step.',
      'Dynamic module values, live metrics, and workspace data are intentionally not part of this plan.',
    ],
  };
}

const tooltipDensityOperations: Record<
  RuntimeStaticCorrelationPreviewState['tooltipDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--correlation-chart-tooltip-text-size', '8px'],
    ['--correlation-chart-tooltip-title-size', '8.8px'],
  ],
  compact: [
    ['--correlation-chart-tooltip-text-size', '7.4px'],
    ['--correlation-chart-tooltip-title-size', '8.1px'],
  ],
  comfortable: [
    ['--correlation-chart-tooltip-text-size', '8.8px'],
    ['--correlation-chart-tooltip-title-size', '9.4px'],
  ],
};

const insightDensityOperations: Record<
  RuntimeStaticCorrelationPreviewState['insightDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--correlation-insight-card-padding-y', '7px'],
    ['--correlation-insight-card-padding-x', '8px'],
  ],
  compact: [
    ['--correlation-insight-card-padding-y', '5px'],
    ['--correlation-insight-card-padding-x', '7px'],
  ],
  comfortable: [
    ['--correlation-insight-card-padding-y', '10px'],
    ['--correlation-insight-card-padding-x', '11px'],
  ],
};

export function createRuntimeStaticCorrelationSourcePatchPlan(
  node: EditableDesignNode,
  acceptedPreview: RuntimeStaticCorrelationPreviewState,
): SourcePatchPlan {
  const targetFile = 'apps/tools/agent-runtime-observer/src/styles.css';
  const cssVariableOperations = [
    ['--correlation-chart-grid-opacity', String(acceptedPreview.gridOpacity)],
    ['--correlation-chart-point-scale', String(acceptedPreview.pointScale)],
    ...tooltipDensityOperations[acceptedPreview.tooltipDensity],
    ...insightDensityOperations[acceptedPreview.insightDensity],
  ].map(([variable, value]) => ({
    variable,
    value,
    targetFile,
  }));

  return {
    schemaVersion: 'source-patch-plan/v1',
    id: `source-plan-${node.id}`,
    nodeId: node.id,
    status: 'planned',
    acceptedPreview,
    writeScopes: node.writeScopes,
    cssVariableOperations,
    validationGates: node.validationGates,
    notes: [
      `Generated from ${EDITABLE_DESIGN_MODEL_VERSION}.`,
      'This plan is a preview-to-source bridge only; applying the patch still requires an explicit source edit step.',
      'Dynamic point coordinates, live module labels, tooltip values, and workspace data are intentionally not part of this plan.',
    ],
  };
}

const selectedDetailTabOperations: Record<
  SelectedModuleDetailPreviewState['tabRhythm'],
  Array<[string, string]>
> = {
  target: [
    ['--selected-detail-tab-gap', '12px'],
    ['--selected-detail-tab-padding-bottom', '5px'],
  ],
  compact: [
    ['--selected-detail-tab-gap', '8px'],
    ['--selected-detail-tab-padding-bottom', '4px'],
  ],
  comfortable: [
    ['--selected-detail-tab-gap', '16px'],
    ['--selected-detail-tab-padding-bottom', '7px'],
  ],
};

const selectedDetailFactOperations: Record<
  SelectedModuleDetailPreviewState['factDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--selected-detail-fact-row-padding-y', '3px'],
    ['--selected-detail-fact-label-width', '82px'],
    ['--selected-detail-decision-gap', '6px'],
  ],
  compact: [
    ['--selected-detail-fact-row-padding-y', '2px'],
    ['--selected-detail-fact-label-width', '76px'],
    ['--selected-detail-decision-gap', '5px'],
  ],
  comfortable: [
    ['--selected-detail-fact-row-padding-y', '5px'],
    ['--selected-detail-fact-label-width', '92px'],
    ['--selected-detail-decision-gap', '8px'],
  ],
};

const selectedDetailIssueOperations: Record<
  SelectedModuleDetailPreviewState['issueDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--selected-detail-issue-row-padding-y', '2px'],
    ['--selected-detail-issue-gap', '4px'],
    ['--selected-detail-issue-dot-size', '5px'],
  ],
  compact: [
    ['--selected-detail-issue-row-padding-y', '1px'],
    ['--selected-detail-issue-gap', '3px'],
    ['--selected-detail-issue-dot-size', '4px'],
  ],
  comfortable: [
    ['--selected-detail-issue-row-padding-y', '4px'],
    ['--selected-detail-issue-gap', '6px'],
    ['--selected-detail-issue-dot-size', '6px'],
  ],
};

export function createSelectedModuleDetailSourcePatchPlan(
  node: EditableDesignNode,
  acceptedPreview: SelectedModuleDetailPreviewState,
): SourcePatchPlan {
  const targetFile = 'apps/tools/agent-runtime-observer/src/styles.css';
  const cssVariableOperations = [
    ...selectedDetailTabOperations[acceptedPreview.tabRhythm],
    ...selectedDetailFactOperations[acceptedPreview.factDensity],
    ...selectedDetailIssueOperations[acceptedPreview.issueDensity],
  ].map(([variable, value]) => ({
    variable,
    value,
    targetFile,
  }));

  return {
    schemaVersion: 'source-patch-plan/v1',
    id: `source-plan-${node.id}`,
    nodeId: node.id,
    status: 'planned',
    acceptedPreview,
    writeScopes: node.writeScopes,
    cssVariableOperations,
    validationGates: node.validationGates,
    notes: [
      `Generated from ${EDITABLE_DESIGN_MODEL_VERSION}.`,
      'This plan is a preview-to-source bridge only; applying the patch still requires an explicit source edit step.',
      'Dynamic module names, paths, issue text, and tab content values are intentionally not part of this plan.',
    ],
  };
}

const evidenceTimelineRowOperations: Record<
  EvidenceTimelinePreviewState['rowDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--evidence-row-min-height', '42px'],
    ['--evidence-row-padding-y', '5px'],
    ['--evidence-row-padding-x', '8px'],
    ['--evidence-row-gap', '6px'],
  ],
  compact: [
    ['--evidence-row-min-height', '34px'],
    ['--evidence-row-padding-y', '3px'],
    ['--evidence-row-padding-x', '7px'],
    ['--evidence-row-gap', '5px'],
  ],
  comfortable: [
    ['--evidence-row-min-height', '50px'],
    ['--evidence-row-padding-y', '7px'],
    ['--evidence-row-padding-x', '10px'],
    ['--evidence-row-gap', '8px'],
  ],
};

const evidenceTimelineMarkerOperations: Record<
  EvidenceTimelinePreviewState['markerSize'],
  Array<[string, string]>
> = {
  target: [['--evidence-row-marker-size', '7px']],
  small: [['--evidence-row-marker-size', '5px']],
  large: [['--evidence-row-marker-size', '9px']],
};

const evidenceTimelineSummaryOperations: Record<
  EvidenceTimelinePreviewState['summaryRhythm'],
  Array<[string, string]>
> = {
  target: [
    ['--evidence-summary-margin-top', '2px'],
    ['--evidence-summary-line-height', '1.2'],
  ],
  compact: [
    ['--evidence-summary-margin-top', '1px'],
    ['--evidence-summary-line-height', '1.12'],
  ],
  comfortable: [
    ['--evidence-summary-margin-top', '4px'],
    ['--evidence-summary-line-height', '1.32'],
  ],
};

export function createEvidenceTimelineSourcePatchPlan(
  node: EditableDesignNode,
  acceptedPreview: EvidenceTimelinePreviewState,
): SourcePatchPlan {
  const targetFile = 'apps/tools/agent-runtime-observer/src/styles.css';
  const cssVariableOperations = [
    ...evidenceTimelineRowOperations[acceptedPreview.rowDensity],
    ...evidenceTimelineMarkerOperations[acceptedPreview.markerSize],
    ['--evidence-row-source-width', `${acceptedPreview.sourceWidth}px`],
    ...evidenceTimelineSummaryOperations[acceptedPreview.summaryRhythm],
  ].map(([variable, value]) => ({
    variable,
    value,
    targetFile,
  }));

  return {
    schemaVersion: 'source-patch-plan/v1',
    id: `source-plan-${node.id}`,
    nodeId: node.id,
    status: 'planned',
    acceptedPreview,
    writeScopes: node.writeScopes,
    cssVariableOperations,
    validationGates: node.validationGates,
    notes: [
      `Generated from ${EDITABLE_DESIGN_MODEL_VERSION}.`,
      'This plan is a preview-to-source bridge only; applying the patch still requires an explicit source edit step.',
      'Dynamic event titles, summaries, timestamps, raw JSON, and filtering state are intentionally not part of this plan.',
    ],
  };
}

const runtimeCardDensityOperations: Record<
  RuntimeRiskOverviewPreviewState['cardDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--runtime-card-height', '79px'],
    ['--runtime-card-padding-y', '8px'],
    ['--runtime-card-padding-x', '9px'],
    ['--runtime-card-gap', '10px'],
  ],
  compact: [
    ['--runtime-card-height', '70px'],
    ['--runtime-card-padding-y', '6px'],
    ['--runtime-card-padding-x', '7px'],
    ['--runtime-card-gap', '7px'],
  ],
  comfortable: [
    ['--runtime-card-height', '90px'],
    ['--runtime-card-padding-y', '10px'],
    ['--runtime-card-padding-x', '11px'],
    ['--runtime-card-gap', '12px'],
  ],
};

const runtimeValueScaleOperations: Record<
  RuntimeRiskOverviewPreviewState['valueScale'],
  Array<[string, string]>
> = {
  target: [
    ['--runtime-card-value-font-size', 'var(--type-metric-value)'],
    ['--runtime-card-value-margin-top', '5px'],
  ],
  small: [
    ['--runtime-card-value-font-size', '17px'],
    ['--runtime-card-value-margin-top', '4px'],
  ],
  large: [
    ['--runtime-card-value-font-size', '22px'],
    ['--runtime-card-value-margin-top', '6px'],
  ],
};

const runtimeSparklineOperations: Record<
  RuntimeRiskOverviewPreviewState['sparklineStyle'],
  Array<[string, string]>
> = {
  target: [
    ['--runtime-sparkline-height', '20px'],
    ['--runtime-sparkline-opacity', '0.88'],
    ['--runtime-sparkline-stroke-width', '2'],
  ],
  quiet: [
    ['--runtime-sparkline-height', '18px'],
    ['--runtime-sparkline-opacity', '0.62'],
    ['--runtime-sparkline-stroke-width', '1.35'],
  ],
  bold: [
    ['--runtime-sparkline-height', '24px'],
    ['--runtime-sparkline-opacity', '1'],
    ['--runtime-sparkline-stroke-width', '2.4'],
  ],
};

export function createRuntimeRiskOverviewSourcePatchPlan(
  node: EditableDesignNode,
  acceptedPreview: RuntimeRiskOverviewPreviewState,
): SourcePatchPlan {
  const targetFile = 'apps/tools/agent-runtime-observer/src/styles.css';
  const cssVariableOperations = [
    ...runtimeCardDensityOperations[acceptedPreview.cardDensity],
    ...runtimeValueScaleOperations[acceptedPreview.valueScale],
    ...runtimeSparklineOperations[acceptedPreview.sparklineStyle],
  ].map(([variable, value]) => ({
    variable,
    value,
    targetFile,
  }));

  return {
    schemaVersion: 'source-patch-plan/v1',
    id: `source-plan-${node.id}`,
    nodeId: node.id,
    status: 'planned',
    acceptedPreview,
    writeScopes: node.writeScopes,
    cssVariableOperations,
    validationGates: node.validationGates,
    notes: [
      `Generated from ${EDITABLE_DESIGN_MODEL_VERSION}.`,
      'This plan is a preview-to-source bridge only; applying the patch still requires an explicit source edit step.',
      'Dynamic metric values, helper text, risk counts, and sparkline points are intentionally not part of this plan.',
    ],
  };
}

const systemStatusStripDensityOperations: Record<
  SystemStatusStripPreviewState['stripDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--status-strip-min-height', '56px'],
    ['--status-strip-item-padding-y', '7px'],
    ['--status-strip-item-padding-x', '12px'],
    ['--status-strip-item-gap', '3px'],
    ['--status-strip-value-font-size', '13px'],
  ],
  compact: [
    ['--status-strip-min-height', '48px'],
    ['--status-strip-item-padding-y', '5px'],
    ['--status-strip-item-padding-x', '10px'],
    ['--status-strip-item-gap', '2px'],
    ['--status-strip-value-font-size', '12px'],
  ],
  comfortable: [
    ['--status-strip-min-height', '66px'],
    ['--status-strip-item-padding-y', '9px'],
    ['--status-strip-item-padding-x', '15px'],
    ['--status-strip-item-gap', '5px'],
    ['--status-strip-value-font-size', '15px'],
  ],
};

const systemStatusProgressOperations: Record<
  SystemStatusStripPreviewState['progressStyle'],
  Array<[string, string]>
> = {
  target: [
    ['--status-progress-track-height', '3px'],
    ['--status-progress-track-radius', '999px'],
  ],
  slim: [
    ['--status-progress-track-height', '2px'],
    ['--status-progress-track-radius', '999px'],
  ],
  bold: [
    ['--status-progress-track-height', '5px'],
    ['--status-progress-track-radius', '6px'],
  ],
};

const systemStatusAlertChipOperations: Record<
  SystemStatusStripPreviewState['alertChipDensity'],
  Array<[string, string]>
> = {
  target: [
    ['--status-alert-chip-gap', '5px'],
    ['--status-alert-chip-icon-size', '18px'],
    ['--status-alert-chip-font-size', '10px'],
    ['--status-alert-chip-group-gap', '14px'],
  ],
  compact: [
    ['--status-alert-chip-gap', '3px'],
    ['--status-alert-chip-icon-size', '15px'],
    ['--status-alert-chip-font-size', '9px'],
    ['--status-alert-chip-group-gap', '9px'],
  ],
  comfortable: [
    ['--status-alert-chip-gap', '7px'],
    ['--status-alert-chip-icon-size', '21px'],
    ['--status-alert-chip-font-size', '11px'],
    ['--status-alert-chip-group-gap', '18px'],
  ],
};

export function createSystemStatusStripSourcePatchPlan(
  node: EditableDesignNode,
  acceptedPreview: SystemStatusStripPreviewState,
): SourcePatchPlan {
  const targetFile = 'apps/tools/agent-runtime-observer/src/styles.css';
  const cssVariableOperations = [
    ...systemStatusStripDensityOperations[acceptedPreview.stripDensity],
    ['--status-strip-item-min-width', `${acceptedPreview.itemMinWidth}px`],
    ...systemStatusProgressOperations[acceptedPreview.progressStyle],
    ...systemStatusAlertChipOperations[acceptedPreview.alertChipDensity],
  ].map(([variable, value]) => ({
    variable,
    value,
    targetFile,
  }));

  return {
    schemaVersion: 'source-patch-plan/v1',
    id: `source-plan-${node.id}`,
    nodeId: node.id,
    status: 'planned',
    acceptedPreview,
    writeScopes: node.writeScopes,
    cssVariableOperations,
    validationGates: node.validationGates,
    notes: [
      `Generated from ${EDITABLE_DESIGN_MODEL_VERSION}.`,
      'This plan is a preview-to-source bridge only; applying the patch still requires an explicit source edit step.',
      'Dynamic source status, ingestion rates, trace counts, progress width, and alert counts are intentionally not part of this plan.',
    ],
  };
}

export function formatSourcePatchPlan(plan: SourcePatchPlan) {
  const operations = plan.cssVariableOperations
    .map(operation => `- ${operation.variable}: ${operation.value}`)
    .join('\n');
  const scopes = plan.writeScopes.map(scope => `- ${scope}`).join('\n');
  const validation = plan.validationGates.map(gate => `- ${gate}`).join('\n');
  const notes = plan.notes.map(note => `- ${note}`).join('\n');

  return `# Source Patch Plan

Status: ${plan.status}
Node: ${plan.nodeId}

## Accepted Preview

\`\`\`json
${JSON.stringify(plan.acceptedPreview, null, 2)}
\`\`\`

## CSS Variable Operations

${operations}

## Write Scopes

${scopes}

## Validation Gates

${validation}

## Notes

${notes}
`;
}
