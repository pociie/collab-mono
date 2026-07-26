import type {
  EditableAnatomyGraph,
  EditableElementTarget,
  ElementControlSurface,
} from './anatomyTypes';

const MODULE_SOURCE_SCOPE = [
  'apps/tools/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx',
  'apps/tools/agent-runtime-observer/src/styles.css',
];

const RUNTIME_RISK_SOURCE_SCOPE = [
  'apps/tools/agent-runtime-observer/src/components/runtime/RuntimeRiskOverview.tsx',
  'apps/tools/agent-runtime-observer/src/styles.css',
];

const SELECTED_DETAIL_SOURCE_SCOPE = [
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
  'apps/tools/agent-runtime-observer/src/styles.css',
];

const EVIDENCE_TIMELINE_SOURCE_SCOPE = [
  'apps/tools/agent-runtime-observer/src/components/investigation/EvidenceTimeline.tsx',
  'apps/tools/agent-runtime-observer/src/styles.css',
];

const CORRELATION_SOURCE_SCOPE = [
  'apps/tools/agent-runtime-observer/src/components/analysis/RuntimeStaticCorrelation.tsx',
  'apps/tools/agent-runtime-observer/src/styles.css',
];

const STATUS_STRIP_SOURCE_SCOPE = [
  'apps/tools/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx',
  'apps/tools/agent-runtime-observer/src/styles.css',
];

export const MODULE_PRIORITY_ANATOMY_GRAPH: EditableAnatomyGraph = {
  nodeId: 'module-priority-table',
  rootTargetId: 'module-priority-table/root',
  targets: [
    target({
      id: 'module-priority-table/root',
      label: 'Table panel root',
      kind: 'root',
      selector: "[data-component='module-priority-table']",
      editableActions: ['select', 'highlight', 'style', 'resize'],
    }),
    target({
      id: 'module-priority-table/filter-row',
      parentId: 'module-priority-table/root',
      label: 'Filter controls',
      kind: 'container',
      selector: "[data-component='module-filter-row']",
      editableActions: ['select', 'highlight', 'visibility'],
    }),
    target({
      id: 'module-priority-table/table-viewport',
      parentId: 'module-priority-table/root',
      label: 'Table viewport',
      kind: 'container',
      selector: "[data-component='module-table-viewport']",
      editableActions: ['select', 'highlight', 'style', 'resize'],
    }),
    target({
      id: 'module-priority-table/table-grid',
      parentId: 'module-priority-table/table-viewport',
      label: 'Table grid',
      kind: 'container',
      selector: "[data-component='module-table-grid']",
      editableActions: ['select', 'highlight', 'style', 'resize'],
    }),
    target({
      id: 'module-priority-table/header',
      parentId: 'module-priority-table/table-grid',
      label: 'Header row',
      kind: 'row',
      selector: "[data-component='module-table-head']",
      editableActions: ['select', 'highlight', 'style', 'visibility'],
    }),
    target({
      id: 'module-priority-table/body',
      parentId: 'module-priority-table/table-grid',
      label: 'Body rows',
      kind: 'container',
      selector: "[data-component='module-table-body']",
      editableActions: ['select', 'highlight', 'style'],
    }),
    target({
      id: 'module-priority-table/row',
      parentId: 'module-priority-table/body',
      label: 'Module row group',
      kind: 'row',
      selector: "[data-component='module-table-row']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style'],
    }),
    target({
      id: 'module-priority-table/selected-row',
      parentId: 'module-priority-table/row',
      label: 'Selected row state',
      kind: 'state',
      selector: "[data-component='module-table-row'][data-selected='true']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style', 'visibility'],
    }),
    target({
      id: 'module-priority-table/identity-cell',
      parentId: 'module-priority-table/row',
      label: 'Module identity cell',
      kind: 'cell',
      selector: "[data-component='module-identity-cell']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style'],
    }),
    target({
      id: 'module-priority-table/primary-text',
      parentId: 'module-priority-table/identity-cell',
      label: 'Module primary text',
      kind: 'text',
      selector: "[data-slot='module-primary']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style'],
      disabledReason: 'Runtime module names are dynamic data and cannot be edited as static copy.',
    }),
    target({
      id: 'module-priority-table/secondary-text',
      parentId: 'module-priority-table/identity-cell',
      label: 'Module secondary text',
      kind: 'text',
      selector: "[data-slot='module-secondary']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style'],
      disabledReason:
        'Runtime path and role labels are dynamic data and cannot be edited as static copy.',
    }),
    target({
      id: 'module-priority-table/risk-badge',
      parentId: 'module-priority-table/row',
      label: 'Runtime risk badge',
      kind: 'slot',
      selector: "[data-slot='module-runtime-risk']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style'],
    }),
    target({
      id: 'module-priority-table/context-metric',
      parentId: 'module-priority-table/row',
      label: 'Context metric',
      kind: 'cell',
      selector: "[data-slot='module-context']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style'],
    }),
    target({
      id: 'module-priority-table/confidence-metric',
      parentId: 'module-priority-table/row',
      label: 'Confidence metric',
      kind: 'cell',
      selector: "[data-slot='module-confidence']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style'],
    }),
    target({
      id: 'module-priority-table/action-cell',
      parentId: 'module-priority-table/row',
      label: 'Recommended action cell',
      kind: 'cell',
      selector: "[data-slot='module-recommended-action']",
      repeatable: true,
      editableActions: ['select', 'highlight', 'style', 'visibility'],
      disabledReason: 'Recommended action values are runtime refactor recommendations.',
    }),
  ],
  edges: [
    edge('module-priority-table/root', 'module-priority-table/filter-row'),
    edge('module-priority-table/root', 'module-priority-table/table-viewport'),
    edge('module-priority-table/table-viewport', 'module-priority-table/table-grid'),
    edge('module-priority-table/table-grid', 'module-priority-table/header'),
    edge('module-priority-table/table-grid', 'module-priority-table/body'),
    edge('module-priority-table/body', 'module-priority-table/row', 'renders-list'),
    edge('module-priority-table/row', 'module-priority-table/selected-row', 'controls-state'),
    edge('module-priority-table/row', 'module-priority-table/identity-cell'),
    edge('module-priority-table/identity-cell', 'module-priority-table/primary-text', 'labels'),
    edge('module-priority-table/identity-cell', 'module-priority-table/secondary-text', 'labels'),
    edge('module-priority-table/row', 'module-priority-table/risk-badge'),
    edge('module-priority-table/row', 'module-priority-table/context-metric'),
    edge('module-priority-table/row', 'module-priority-table/confidence-metric'),
    edge('module-priority-table/row', 'module-priority-table/action-cell'),
  ],
  states: [
    {
      id: 'module-priority-table/selected-row-state',
      label: 'Selected',
      selector: "[data-component='module-table-row'][data-selected='true']",
      appliesToTargetIds: ['module-priority-table/selected-row'],
    },
  ],
  repeatedGroups: [
    {
      id: 'module-priority-table/module-row-group',
      label: 'Module rows',
      itemTargetId: 'module-priority-table/row',
      selector: "[data-component='module-table-row']",
      maxPreviewItems: 8,
    },
  ],
};

export const RUNTIME_RISK_ANATOMY_GRAPH: EditableAnatomyGraph = graph({
  nodeId: 'runtime-risk-overview',
  sourceScope: RUNTIME_RISK_SOURCE_SCOPE,
  root: {
    id: 'runtime-risk-overview/root',
    label: 'Runtime risk overview',
    selector: "[data-component='runtime-risk-overview']",
  },
  targets: [
    {
      id: 'runtime-risk-overview/title',
      parentId: 'runtime-risk-overview/root',
      label: 'Section title',
      kind: 'text',
      selector: "[data-slot='runtime-risk-title']",
      editableActions: ['select', 'highlight', 'style', 'content'],
      dynamicDataPolicy: 'static-design-copy-only',
    },
    {
      id: 'runtime-risk-overview/card',
      parentId: 'runtime-risk-overview/root',
      label: 'Metric card',
      kind: 'cell',
      selector: "[data-component='runtime-card']",
    },
    {
      id: 'runtime-risk-overview/value',
      parentId: 'runtime-risk-overview/card',
      label: 'Metric value',
      kind: 'text',
      selector: "[data-slot='metric-value']",
    },
    {
      id: 'runtime-risk-overview/sparkline',
      parentId: 'runtime-risk-overview/card',
      label: 'Sparkline',
      kind: 'chart',
      selector: "[data-component='runtime-sparkline']",
    },
  ],
});

export const SELECTED_DETAIL_ANATOMY_GRAPH: EditableAnatomyGraph = graph({
  nodeId: 'selected-module-detail',
  sourceScope: SELECTED_DETAIL_SOURCE_SCOPE,
  root: {
    id: 'selected-module-detail/root',
    label: 'Selected module detail',
    selector: "[data-component='selected-module-detail']",
  },
  targets: [
    {
      id: 'selected-module-detail/identity',
      parentId: 'selected-module-detail/root',
      label: 'Module identity',
      kind: 'container',
      selector: "[data-component='selected-detail-identity']",
    },
    {
      id: 'selected-module-detail/name',
      parentId: 'selected-module-detail/identity',
      label: 'Module name',
      kind: 'text',
      selector: "[data-slot='selected-name']",
      disabledReason: 'Selected module names are runtime data and cannot be edited as static copy.',
    },
    {
      id: 'selected-module-detail/secondary',
      parentId: 'selected-module-detail/identity',
      label: 'Module secondary label',
      kind: 'text',
      selector: "[data-slot='selected-secondary']",
      disabledReason: 'Module path labels are runtime data and cannot be edited as static copy.',
    },
    {
      id: 'selected-module-detail/tabs',
      parentId: 'selected-module-detail/root',
      label: 'Detail tabs',
      kind: 'container',
      selector: "[data-slot='detail-tabs']",
    },
    {
      id: 'selected-module-detail/panel',
      parentId: 'selected-module-detail/root',
      label: 'Tab content',
      kind: 'container',
      selector: "[data-component='selected-detail-tab-panel']",
    },
    {
      id: 'selected-module-detail/verdict',
      parentId: 'selected-module-detail/panel',
      label: 'Verdict text',
      kind: 'text',
      selector: "[data-slot='selected-verdict']",
      disabledReason: 'Verdict values are runtime analysis data.',
    },
    {
      id: 'selected-module-detail/action',
      parentId: 'selected-module-detail/panel',
      label: 'Proposed action',
      kind: 'text',
      selector: "[data-slot='proposed-action']",
      disabledReason: 'Recommended actions are runtime refactor recommendations.',
    },
    {
      id: 'selected-module-detail/issue-list',
      parentId: 'selected-module-detail/panel',
      label: 'Issue list',
      kind: 'container',
      selector: "[data-component='selected-detail-issue-list']",
    },
    {
      id: 'selected-module-detail/issue-row',
      parentId: 'selected-module-detail/issue-list',
      label: 'Issue row',
      kind: 'row',
      selector: "[data-component='selected-detail-issue-row']",
      repeatable: true,
    },
  ],
});

export const EVIDENCE_TIMELINE_ANATOMY_GRAPH: EditableAnatomyGraph = graph({
  nodeId: 'evidence-timeline',
  sourceScope: EVIDENCE_TIMELINE_SOURCE_SCOPE,
  root: {
    id: 'evidence-timeline/root',
    label: 'Evidence timeline',
    selector: "[data-component='evidence-timeline']",
  },
  targets: [
    {
      id: 'evidence-timeline/header',
      parentId: 'evidence-timeline/root',
      label: 'Timeline header',
      kind: 'container',
      selector: "[data-component='evidence-timeline-header']",
    },
    {
      id: 'evidence-timeline/toolbar',
      parentId: 'evidence-timeline/header',
      label: 'Filter toolbar',
      kind: 'container',
      selector: "[data-component='evidence-toolbar']",
    },
    {
      id: 'evidence-timeline/filter-toggle',
      parentId: 'evidence-timeline/toolbar',
      label: 'Evidence filter toggle',
      kind: 'cell',
      selector: "[data-component='evidence-filter-toggle']",
      repeatable: true,
    },
    {
      id: 'evidence-timeline/list',
      parentId: 'evidence-timeline/root',
      label: 'Evidence list',
      kind: 'container',
      selector: "[data-component='evidence-list']",
    },
    {
      id: 'evidence-timeline/row',
      parentId: 'evidence-timeline/list',
      label: 'Evidence row',
      kind: 'row',
      selector: "[data-component='evidence-row']",
      repeatable: true,
    },
    {
      id: 'evidence-timeline/marker',
      parentId: 'evidence-timeline/row',
      label: 'Event marker',
      kind: 'icon',
      selector: "[data-component='evidence-row-marker']",
      repeatable: true,
    },
    {
      id: 'evidence-timeline/source',
      parentId: 'evidence-timeline/row',
      label: 'Event source',
      kind: 'text',
      selector: "[data-slot='event-source']",
      repeatable: true,
      disabledReason: 'Event source labels are runtime evidence data.',
    },
    {
      id: 'evidence-timeline/title',
      parentId: 'evidence-timeline/row',
      label: 'Event title',
      kind: 'text',
      selector: "[data-slot='event-title']",
      repeatable: true,
      disabledReason: 'Event titles are runtime evidence data.',
    },
    {
      id: 'evidence-timeline/summary',
      parentId: 'evidence-timeline/row',
      label: 'Event summary',
      kind: 'text',
      selector: "[data-slot='event-summary']",
      repeatable: true,
      disabledReason: 'Event summaries are runtime evidence data.',
    },
    {
      id: 'evidence-timeline/time',
      parentId: 'evidence-timeline/row',
      label: 'Event time',
      kind: 'text',
      selector: "[data-slot='event-time']",
      repeatable: true,
      disabledReason: 'Event timestamps are runtime evidence data.',
    },
  ],
});

export const RUNTIME_STATIC_CORRELATION_ANATOMY_GRAPH: EditableAnatomyGraph = graph({
  nodeId: 'runtime-static-correlation',
  sourceScope: CORRELATION_SOURCE_SCOPE,
  root: {
    id: 'runtime-static-correlation/root',
    label: 'Runtime static correlation',
    selector: "[data-component='runtime-static-correlation']",
  },
  targets: [
    {
      id: 'runtime-static-correlation/chart',
      parentId: 'runtime-static-correlation/root',
      label: 'Chart viewport',
      kind: 'chart',
      selector: "[data-slot='chart-viewport']",
    },
    {
      id: 'runtime-static-correlation/grid',
      parentId: 'runtime-static-correlation/chart',
      label: 'Chart grid',
      kind: 'chart',
      selector: "[data-slot='grid-layer']",
    },
    {
      id: 'runtime-static-correlation/points',
      parentId: 'runtime-static-correlation/chart',
      label: 'Point layer',
      kind: 'chart',
      selector: "[data-slot='point-layer']",
    },
    {
      id: 'runtime-static-correlation/point',
      parentId: 'runtime-static-correlation/points',
      label: 'Module point',
      kind: 'state',
      selector: "[data-slot='point']",
      repeatable: true,
    },
    {
      id: 'runtime-static-correlation/tooltip',
      parentId: 'runtime-static-correlation/chart',
      label: 'Chart tooltip',
      kind: 'container',
      selector: "[data-slot='tooltip']",
    },
    {
      id: 'runtime-static-correlation/tooltip-title',
      parentId: 'runtime-static-correlation/tooltip',
      label: 'Tooltip title',
      kind: 'text',
      selector: "[data-slot='tooltip-title']",
      disabledReason: 'Tooltip labels are selected module runtime data.',
    },
    {
      id: 'runtime-static-correlation/insights',
      parentId: 'runtime-static-correlation/root',
      label: 'Insight grid',
      kind: 'container',
      selector: "[data-slot='insight-grid']",
    },
    {
      id: 'runtime-static-correlation/insight-card',
      parentId: 'runtime-static-correlation/insights',
      label: 'Insight card',
      kind: 'cell',
      selector: "[data-slot='insight-card']",
      repeatable: true,
    },
  ],
});

export const SYSTEM_STATUS_STRIP_ANATOMY_GRAPH: EditableAnatomyGraph = graph({
  nodeId: 'system-status-strip',
  sourceScope: STATUS_STRIP_SOURCE_SCOPE,
  root: {
    id: 'system-status-strip/root',
    label: 'System status strip',
    selector: "[data-component='system-status-strip']",
  },
  targets: [
    {
      id: 'system-status-strip/item',
      parentId: 'system-status-strip/root',
      label: 'Status item',
      kind: 'cell',
      selector: "[data-slot='status-item-body']",
      repeatable: true,
    },
    {
      id: 'system-status-strip/label',
      parentId: 'system-status-strip/item',
      label: 'Status label',
      kind: 'text',
      selector: "[data-slot='status-label']",
      repeatable: true,
      disabledReason: 'Status labels are generated by the telemetry model.',
    },
    {
      id: 'system-status-strip/value',
      parentId: 'system-status-strip/item',
      label: 'Status value',
      kind: 'text',
      selector: "[data-slot='status-value']",
      repeatable: true,
      disabledReason: 'Status values are runtime telemetry data.',
    },
    {
      id: 'system-status-strip/helper',
      parentId: 'system-status-strip/item',
      label: 'Status helper',
      kind: 'text',
      selector: "[data-slot='status-helper']",
      repeatable: true,
      disabledReason: 'Status helper copy reflects runtime telemetry state.',
    },
    {
      id: 'system-status-strip/progress',
      parentId: 'system-status-strip/item',
      label: 'Progress track',
      kind: 'state',
      selector: "[data-slot='progress-track']",
    },
    {
      id: 'system-status-strip/alerts',
      parentId: 'system-status-strip/item',
      label: 'Alert group',
      kind: 'container',
      selector: "[data-slot='alert-chip-group']",
    },
    {
      id: 'system-status-strip/chip',
      parentId: 'system-status-strip/alerts',
      label: 'Alert chip',
      kind: 'cell',
      selector: "[data-slot='alert-chip']",
      repeatable: true,
    },
  ],
});

const ANATOMY_GRAPHS = [
  MODULE_PRIORITY_ANATOMY_GRAPH,
  RUNTIME_RISK_ANATOMY_GRAPH,
  SELECTED_DETAIL_ANATOMY_GRAPH,
  EVIDENCE_TIMELINE_ANATOMY_GRAPH,
  RUNTIME_STATIC_CORRELATION_ANATOMY_GRAPH,
  SYSTEM_STATUS_STRIP_ANATOMY_GRAPH,
];

export function anatomyGraphForNode(nodeId?: string) {
  return ANATOMY_GRAPHS.find(graph => graph.nodeId === nodeId) ?? null;
}

export function targetById(graph: EditableAnatomyGraph | null, targetId?: string) {
  if (!graph || !targetId) return null;
  return graph.targets.find(target => target.id === targetId) ?? null;
}

export function targetBySelector(graph: EditableAnatomyGraph | null, selector?: string) {
  if (!graph || !selector) return null;
  return graph.targets.find(target => target.selector === selector) ?? null;
}

export function targetAndGraphBySelector(selector?: string, preferredNodeId?: string) {
  if (!selector) return null;
  const preferredGraphs = preferredNodeId
    ? ANATOMY_GRAPHS.filter(graph => graph.nodeId === preferredNodeId)
    : [];
  const fallbackGraphs = ANATOMY_GRAPHS.filter(graph => graph.nodeId !== preferredNodeId);
  for (const graph of [...preferredGraphs, ...fallbackGraphs]) {
    const selectedTarget = targetBySelector(graph, selector);
    if (selectedTarget) return { graph, target: selectedTarget };
  }
  return null;
}

export function controlSurfaceForTarget(
  graph: EditableAnatomyGraph,
  selectedTarget: EditableElementTarget,
): ElementControlSurface {
  return {
    targetId: selectedTarget.id,
    label: selectedTarget.label,
    kind: selectedTarget.kind,
    breadcrumb: targetBreadcrumb(graph, selectedTarget),
    status: selectedTarget.status,
    actions: [
      { id: 'highlight', label: 'Highlight', enabled: true, previewOnly: true },
      {
        id: 'hide-preview',
        label: 'Hide in preview',
        enabled: selectedTarget.editableActions.includes('visibility'),
        disabledReason: selectedTarget.editableActions.includes('visibility')
          ? undefined
          : 'Visibility is not enabled for this target.',
        previewOnly: true,
      },
      {
        id: 'show-preview',
        label: 'Show preview',
        enabled: selectedTarget.editableActions.includes('visibility'),
        previewOnly: true,
      },
      {
        id: 'style',
        label: 'Style',
        enabled: selectedTarget.editableActions.includes('style'),
        disabledReason: selectedTarget.editableActions.includes('style')
          ? undefined
          : 'No style controls are bound yet.',
        previewOnly: true,
      },
      {
        id: 'content',
        label: 'Content',
        enabled: selectedTarget.dynamicDataPolicy === 'static-design-copy-only',
        disabledReason:
          selectedTarget.dynamicDataPolicy === 'static-design-copy-only'
            ? undefined
            : (selectedTarget.disabledReason ??
              'Runtime data is preserved and cannot be edited as static copy.'),
        previewOnly: false,
      },
      {
        id: 'resize',
        label: 'Resize',
        enabled: selectedTarget.editableActions.includes('resize'),
        disabledReason: selectedTarget.editableActions.includes('resize')
          ? undefined
          : 'Resize is available only for layout-capable containers.',
        previewOnly: true,
      },
      {
        id: 'reorder',
        label: 'Reorder',
        enabled: false,
        disabledReason:
          'Reorder is blocked until repeated-group source mapping and layout constraints are approved.',
        previewOnly: true,
      },
      {
        id: 'delete-proposal',
        label: 'Delete proposal',
        enabled: false,
        disabledReason:
          'Deletion is a source proposal only and is blocked until approval workflow exists.',
        previewOnly: false,
      },
    ],
    styleControlIds: selectedTarget.editableActions.includes('style')
      ? ['module-row-height', 'module-cell-padding-x']
      : [],
    layoutCapabilityIds: selectedTarget.editableActions.includes('resize')
      ? ['width', 'min-width']
      : [],
    sourceScopes: selectedTarget.sourceScope ?? [],
  };
}

function target(
  overrides: Omit<
    EditableElementTarget,
    'nodeId' | 'sourceScope' | 'dynamicDataPolicy' | 'status' | 'repeatable'
  > &
    Partial<EditableElementTarget>,
): EditableElementTarget {
  return {
    nodeId: 'module-priority-table',
    repeatable: false,
    sourceScope: MODULE_SOURCE_SCOPE,
    dynamicDataPolicy: 'preserve-runtime-values',
    status: 'editable',
    ...overrides,
  };
}

function graph({
  nodeId,
  root,
  sourceScope,
  targets,
}: {
  nodeId: string;
  root: { id: string; label: string; selector: string };
  sourceScope: string[];
  targets: Array<
    Omit<
      EditableElementTarget,
      'nodeId' | 'sourceScope' | 'dynamicDataPolicy' | 'status' | 'editableActions' | 'repeatable'
    > &
      Partial<EditableElementTarget>
  >;
}): EditableAnatomyGraph {
  const rootTarget = targetFor(nodeId, sourceScope, {
    id: root.id,
    label: root.label,
    kind: 'root',
    selector: root.selector,
    editableActions: ['select', 'highlight', 'style', 'resize'],
  });
  const childTargets = targets.map(target =>
    targetFor(nodeId, sourceScope, {
      editableActions: defaultActionsForKind(target.kind),
      ...target,
    }),
  );
  return {
    nodeId,
    rootTargetId: root.id,
    targets: [rootTarget, ...childTargets],
    edges: childTargets.map(target =>
      edge(target.parentId ?? root.id, target.id, edgeRelationshipForKind(target.kind)),
    ),
    states: childTargets
      .filter(target => target.kind === 'state')
      .map(target => ({
        id: `${target.id}-state`,
        label: target.label,
        selector: target.selector,
        appliesToTargetIds: [target.id],
      })),
    repeatedGroups: childTargets
      .filter(target => target.repeatable)
      .map(target => ({
        id: `${target.id}-group`,
        label: `${target.label}s`,
        itemTargetId: target.id,
        selector: target.selector,
        maxPreviewItems: 8,
      })),
  };
}

function targetFor(
  nodeId: string,
  sourceScope: string[],
  overrides: Omit<
    EditableElementTarget,
    'nodeId' | 'sourceScope' | 'dynamicDataPolicy' | 'status' | 'repeatable'
  > &
    Partial<EditableElementTarget>,
): EditableElementTarget {
  return {
    nodeId,
    repeatable: false,
    sourceScope,
    dynamicDataPolicy: 'preserve-runtime-values',
    status: 'editable',
    ...overrides,
  };
}

function defaultActionsForKind(
  kind: EditableElementTarget['kind'],
): EditableElementTarget['editableActions'] {
  if (kind === 'root' || kind === 'container' || kind === 'chart')
    return ['select', 'highlight', 'style', 'resize'];
  if (kind === 'row' || kind === 'cell' || kind === 'state' || kind === 'slot' || kind === 'icon')
    return ['select', 'highlight', 'style'];
  if (kind === 'text') return ['select', 'highlight', 'style'];
  return ['select', 'highlight'];
}

function edgeRelationshipForKind(
  kind: EditableElementTarget['kind'],
): EditableAnatomyGraph['edges'][number]['relationship'] {
  if (kind === 'state') return 'controls-state';
  if (kind === 'text') return 'labels';
  if (kind === 'icon') return 'decorates';
  if (kind === 'row') return 'renders-list';
  return 'contains';
}

function edge(
  parentId: string,
  childId: string,
  relationship: EditableAnatomyGraph['edges'][number]['relationship'] = 'contains',
) {
  return { parentId, childId, relationship };
}

function targetBreadcrumb(graph: EditableAnatomyGraph, selectedTarget: EditableElementTarget) {
  const labels = [selectedTarget.label];
  let parentId = selectedTarget.parentId;
  while (parentId) {
    const parent = graph.targets.find(target => target.id === parentId);
    if (!parent) break;
    labels.unshift(parent.label);
    parentId = parent.parentId;
  }
  return labels;
}
