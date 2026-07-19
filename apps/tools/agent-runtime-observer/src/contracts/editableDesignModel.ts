import type { OptionEComponentGroup, OptionEComponentId } from './optionEComponentRegistry';

export type EditablePropertyKind = 'token' | 'layout' | 'slot' | 'state' | 'density' | 'visibility';

export type EditablePreviewAdapter =
  | 'css-variable-override'
  | 'class-toggle'
  | 'attribute-toggle'
  | 'inline-style-override';

export type EditableDesignProperty = {
  id: string;
  label: string;
  kind: EditablePropertyKind;
  target: string;
  previewAdapter: EditablePreviewAdapter;
  sourceAdapter?: string;
  validationGate?: string;
};

export type EditableDesignNode = {
  id: OptionEComponentId;
  label: string;
  group: OptionEComponentGroup;
  selector: string;
  componentFiles: string[];
  editableProperties: EditableDesignProperty[];
  writeScopes: string[];
  validationGates: string[];
};

export const EDITABLE_DESIGN_MODEL_VERSION = 'editable-design-model/v1';

export const AGENT_RUNTIME_OBSERVER_EDITABLE_NODES = [
  {
    id: 'module-priority-table',
    label: 'Module Priority Table',
    group: 'module-priority',
    selector: "[data-component='module-priority-table']",
    componentFiles: [
      'apps/tools/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    editableProperties: [
      {
        id: 'module-table-density',
        label: 'Table density',
        kind: 'density',
        target: "[data-component='module-table-grid']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'module-priority-table-css',
        validationGate: 'module-priority-table-density',
      },
      {
        id: 'module-table-min-width',
        label: 'Table minimum width',
        kind: 'layout',
        target: "[data-component='module-table-grid']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'module-priority-table-css',
        validationGate: 'module-priority-table-horizontal-overflow',
      },
      {
        id: 'module-table-cell-padding',
        label: 'Cell horizontal padding',
        kind: 'density',
        target: "[data-component='module-table-grid']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'module-priority-table-css',
        validationGate: 'module-priority-table-cell-readability',
      },
      {
        id: 'module-table-selected-row-tone',
        label: 'Selected row tone',
        kind: 'state',
        target: "[data-component='module-table-row'][data-selected='true']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'module-priority-table-css',
        validationGate: 'module-priority-table-selected-row-state',
      },
    ],
    writeScopes: [
      'apps/tools/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    validationGates: [
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
      'npm run --silent observer:visual-audit',
    ],
  },
  {
    id: 'runtime-static-correlation',
    label: 'Runtime + Static Correlation',
    group: 'analysis',
    selector: "[data-component='runtime-static-correlation']",
    componentFiles: [
      'apps/tools/agent-runtime-observer/src/components/analysis/RuntimeStaticCorrelation.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    editableProperties: [
      {
        id: 'correlation-chart-grid-opacity',
        label: 'Grid opacity',
        kind: 'token',
        target: "[data-component='correlation-chart-grid']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'runtime-static-correlation-css',
        validationGate: 'runtime-static-correlation-chart-grid',
      },
      {
        id: 'correlation-chart-point-scale',
        label: 'Point scale',
        kind: 'token',
        target: "[data-component='correlation-chart-point']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'runtime-static-correlation-css',
        validationGate: 'runtime-static-correlation-point-treatment',
      },
      {
        id: 'correlation-chart-tooltip-density',
        label: 'Tooltip density',
        kind: 'density',
        target: "[data-component='correlation-chart-tooltip']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'runtime-static-correlation-css',
        validationGate: 'runtime-static-correlation-tooltip-density',
      },
      {
        id: 'correlation-insight-card-density',
        label: 'Insight card density',
        kind: 'density',
        target: "[data-component='correlation-insight-grid']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'runtime-static-correlation-css',
        validationGate: 'runtime-static-correlation-insight-layout',
      },
    ],
    writeScopes: [
      'apps/tools/agent-runtime-observer/src/components/analysis/RuntimeStaticCorrelation.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    validationGates: [
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
      'npm run --silent observer:visual-audit',
    ],
  },
  {
    id: 'selected-module-detail',
    label: 'Selected Module Detail',
    group: 'investigation',
    selector: "[data-component='selected-module-detail']",
    componentFiles: [
      'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    editableProperties: [
      {
        id: 'selected-detail-tab-rhythm',
        label: 'Tab rhythm',
        kind: 'density',
        target: "[data-component='selected-detail-tabs']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'selected-module-detail-css',
        validationGate: 'selected-module-detail-tab-readability',
      },
      {
        id: 'selected-detail-fact-density',
        label: 'Fact grid density',
        kind: 'density',
        target: "[data-component='selected-detail-fact-grid']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'selected-module-detail-css',
        validationGate: 'selected-module-detail-fact-hierarchy',
      },
      {
        id: 'selected-detail-issue-density',
        label: 'Issue row density',
        kind: 'density',
        target: "[data-component='selected-detail-issue-list']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'selected-module-detail-css',
        validationGate: 'selected-module-detail-issue-layout',
      },
    ],
    writeScopes: [
      'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    validationGates: [
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
      'npm run --silent observer:visual-audit',
    ],
  },
  {
    id: 'evidence-timeline',
    label: 'Evidence Timeline',
    group: 'investigation',
    selector: "[data-component='evidence-timeline']",
    componentFiles: [
      'apps/tools/agent-runtime-observer/src/components/investigation/EvidenceTimeline.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    editableProperties: [
      {
        id: 'evidence-timeline-row-density',
        label: 'Row density',
        kind: 'density',
        target: "[data-component='evidence-row']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'evidence-timeline-css',
        validationGate: 'evidence-timeline-row-density',
      },
      {
        id: 'evidence-timeline-marker-size',
        label: 'Marker size',
        kind: 'token',
        target: "[data-component='evidence-row-marker']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'evidence-timeline-css',
        validationGate: 'evidence-timeline-marker-hierarchy',
      },
      {
        id: 'evidence-timeline-source-width',
        label: 'Source label width',
        kind: 'layout',
        target: "[data-slot='event-source']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'evidence-timeline-css',
        validationGate: 'evidence-timeline-source-width',
      },
      {
        id: 'evidence-timeline-summary-rhythm',
        label: 'Summary rhythm',
        kind: 'density',
        target: "[data-slot='event-summary']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'evidence-timeline-css',
        validationGate: 'evidence-timeline-summary-clipping',
      },
    ],
    writeScopes: [
      'apps/tools/agent-runtime-observer/src/components/investigation/EvidenceTimeline.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    validationGates: [
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
      'npm run --silent observer:visual-audit',
    ],
  },
  {
    id: 'runtime-risk-overview',
    label: 'Runtime Risk Overview',
    group: 'runtime',
    selector: "[data-component='runtime-risk-overview']",
    componentFiles: [
      'apps/tools/agent-runtime-observer/src/components/runtime/RuntimeRiskOverview.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    editableProperties: [
      {
        id: 'runtime-card-density',
        label: 'Runtime card density',
        kind: 'density',
        target: "[data-component='runtime-metric-card']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'runtime-risk-overview-css',
        validationGate: 'runtime-risk-overview-card-rhythm',
      },
      {
        id: 'runtime-card-value-scale',
        label: 'Metric value scale',
        kind: 'token',
        target: "[data-slot='metric-value']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'runtime-risk-overview-css',
        validationGate: 'runtime-risk-overview-value-hierarchy',
      },
      {
        id: 'runtime-sparkline-style',
        label: 'Sparkline style',
        kind: 'token',
        target: "[data-component='metric-sparkline-svg']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'runtime-risk-overview-css',
        validationGate: 'runtime-risk-overview-sparkline-weight',
      },
    ],
    writeScopes: [
      'apps/tools/agent-runtime-observer/src/components/runtime/RuntimeRiskOverview.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    validationGates: [
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
      'npm run --silent observer:visual-audit',
    ],
  },
  {
    id: 'system-status-strip',
    label: 'System Status Strip',
    group: 'status',
    selector: "[data-component='system-status-strip']",
    componentFiles: [
      'apps/tools/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    editableProperties: [
      {
        id: 'status-strip-density',
        label: 'Strip density',
        kind: 'density',
        target: "[data-component='system-status-strip']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'system-status-strip-css',
        validationGate: 'system-status-strip-height',
      },
      {
        id: 'status-strip-item-min-width',
        label: 'Status item minimum width',
        kind: 'layout',
        target: "[data-component='status-strip-item']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'system-status-strip-css',
        validationGate: 'system-status-strip-horizontal-overflow',
      },
      {
        id: 'status-progress-style',
        label: 'Progress bar style',
        kind: 'token',
        target: "[data-component='trace-storage-progress-track']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'system-status-strip-css',
        validationGate: 'system-status-strip-progress-style',
      },
      {
        id: 'status-alert-chip-density',
        label: 'Alert chip density',
        kind: 'density',
        target: "[data-component='alert-chip-group']",
        previewAdapter: 'css-variable-override',
        sourceAdapter: 'system-status-strip-css',
        validationGate: 'system-status-strip-alert-chip-grouping',
      },
    ],
    writeScopes: [
      'apps/tools/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx',
      'apps/tools/agent-runtime-observer/src/styles.css',
    ],
    validationGates: [
      'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
      'npm run --silent observer:visual-audit',
    ],
  },
] satisfies EditableDesignNode[];

export function editableNodeById(id: OptionEComponentId) {
  return AGENT_RUNTIME_OBSERVER_EDITABLE_NODES.find(node => node.id === id);
}
