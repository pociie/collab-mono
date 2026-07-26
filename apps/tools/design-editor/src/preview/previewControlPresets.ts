import type { VisibleControlGroup } from '../mcp/toolTypes';
import type { ControlPreviewRequest, PreviewOperation } from './previewMessages';

type CssVariableTuple = [property: string, value: string];

type ControlPreset = {
  label: string;
  values: CssVariableTuple[];
};

const CONTROL_PRESETS: Record<string, ControlPreset[]> = {
  'module-table-density': [
    {
      label: 'Target',
      values: [
        ['--module-table-row-height', '29px'],
        ['--module-table-header-font-size', '8px'],
        ['--module-table-body-font-size', '10px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--module-table-row-height', '25px'],
        ['--module-table-header-font-size', '7.5px'],
        ['--module-table-body-font-size', '9px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--module-table-row-height', '34px'],
        ['--module-table-header-font-size', '9px'],
        ['--module-table-body-font-size', '11px'],
      ],
    },
  ],
  'module-table-min-width': [
    { label: 'Target', values: [['--module-table-min-width', '860px']] },
    { label: 'Narrow', values: [['--module-table-min-width', '780px']] },
    { label: 'Wide', values: [['--module-table-min-width', '940px']] },
  ],
  'module-table-cell-padding': [
    { label: 'Target', values: [['--module-table-cell-padding-x', '8px']] },
    { label: 'Tight', values: [['--module-table-cell-padding-x', '5px']] },
    { label: 'Open', values: [['--module-table-cell-padding-x', '11px']] },
  ],
  'module-table-selected-row-tone': [
    {
      label: 'Option E',
      values: [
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
    },
    {
      label: 'Strong',
      values: [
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
    },
    {
      label: 'Quiet',
      values: [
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
    },
  ],
  'correlation-chart-grid-opacity': [
    { label: 'Target', values: [['--correlation-chart-grid-opacity', '0.8']] },
    { label: 'Soft', values: [['--correlation-chart-grid-opacity', '0.45']] },
    { label: 'Strong', values: [['--correlation-chart-grid-opacity', '1']] },
  ],
  'correlation-chart-point-scale': [
    { label: 'Target', values: [['--correlation-chart-point-scale', '1']] },
    { label: 'Small', values: [['--correlation-chart-point-scale', '0.82']] },
    { label: 'Large', values: [['--correlation-chart-point-scale', '1.22']] },
  ],
  'correlation-chart-tooltip-density': [
    {
      label: 'Target',
      values: [
        ['--correlation-chart-tooltip-text-size', '8px'],
        ['--correlation-chart-tooltip-title-size', '8.8px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--correlation-chart-tooltip-text-size', '7.4px'],
        ['--correlation-chart-tooltip-title-size', '8.1px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--correlation-chart-tooltip-text-size', '8.8px'],
        ['--correlation-chart-tooltip-title-size', '9.4px'],
      ],
    },
  ],
  'correlation-insight-card-density': [
    {
      label: 'Target',
      values: [
        ['--correlation-insight-card-padding-y', '7px'],
        ['--correlation-insight-card-padding-x', '8px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--correlation-insight-card-padding-y', '5px'],
        ['--correlation-insight-card-padding-x', '7px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--correlation-insight-card-padding-y', '10px'],
        ['--correlation-insight-card-padding-x', '11px'],
      ],
    },
  ],
  'selected-detail-tab-rhythm': [
    {
      label: 'Target',
      values: [
        ['--selected-detail-tab-gap', '12px'],
        ['--selected-detail-tab-padding-bottom', '5px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--selected-detail-tab-gap', '8px'],
        ['--selected-detail-tab-padding-bottom', '4px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--selected-detail-tab-gap', '16px'],
        ['--selected-detail-tab-padding-bottom', '7px'],
      ],
    },
  ],
  'selected-detail-fact-density': [
    {
      label: 'Target',
      values: [
        ['--selected-detail-fact-row-padding-y', '3px'],
        ['--selected-detail-fact-label-width', '82px'],
        ['--selected-detail-decision-gap', '6px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--selected-detail-fact-row-padding-y', '2px'],
        ['--selected-detail-fact-label-width', '76px'],
        ['--selected-detail-decision-gap', '5px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--selected-detail-fact-row-padding-y', '5px'],
        ['--selected-detail-fact-label-width', '92px'],
        ['--selected-detail-decision-gap', '8px'],
      ],
    },
  ],
  'selected-detail-issue-density': [
    {
      label: 'Target',
      values: [
        ['--selected-detail-issue-row-padding-y', '2px'],
        ['--selected-detail-issue-gap', '4px'],
        ['--selected-detail-issue-dot-size', '5px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--selected-detail-issue-row-padding-y', '1px'],
        ['--selected-detail-issue-gap', '3px'],
        ['--selected-detail-issue-dot-size', '4px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--selected-detail-issue-row-padding-y', '4px'],
        ['--selected-detail-issue-gap', '6px'],
        ['--selected-detail-issue-dot-size', '6px'],
      ],
    },
  ],
  'evidence-timeline-row-density': [
    {
      label: 'Target',
      values: [
        ['--evidence-row-min-height', '42px'],
        ['--evidence-row-padding-y', '5px'],
        ['--evidence-row-padding-x', '8px'],
        ['--evidence-row-gap', '6px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--evidence-row-min-height', '34px'],
        ['--evidence-row-padding-y', '3px'],
        ['--evidence-row-padding-x', '7px'],
        ['--evidence-row-gap', '5px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--evidence-row-min-height', '50px'],
        ['--evidence-row-padding-y', '7px'],
        ['--evidence-row-padding-x', '10px'],
        ['--evidence-row-gap', '8px'],
      ],
    },
  ],
  'evidence-timeline-marker-size': [
    { label: 'Target', values: [['--evidence-row-marker-size', '7px']] },
    { label: 'Small', values: [['--evidence-row-marker-size', '5px']] },
    { label: 'Large', values: [['--evidence-row-marker-size', '9px']] },
  ],
  'evidence-timeline-source-width': [
    { label: 'Target', values: [['--evidence-row-source-width', '116px']] },
    { label: 'Narrow', values: [['--evidence-row-source-width', '92px']] },
    { label: 'Wide', values: [['--evidence-row-source-width', '138px']] },
  ],
  'evidence-timeline-summary-rhythm': [
    {
      label: 'Target',
      values: [
        ['--evidence-summary-margin-top', '2px'],
        ['--evidence-summary-line-height', '1.2'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--evidence-summary-margin-top', '1px'],
        ['--evidence-summary-line-height', '1.12'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--evidence-summary-margin-top', '4px'],
        ['--evidence-summary-line-height', '1.32'],
      ],
    },
  ],
  'runtime-card-density': [
    {
      label: 'Target',
      values: [
        ['--runtime-card-height', '79px'],
        ['--runtime-card-padding-y', '8px'],
        ['--runtime-card-padding-x', '9px'],
        ['--runtime-card-gap', '10px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--runtime-card-height', '70px'],
        ['--runtime-card-padding-y', '6px'],
        ['--runtime-card-padding-x', '7px'],
        ['--runtime-card-gap', '7px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--runtime-card-height', '90px'],
        ['--runtime-card-padding-y', '10px'],
        ['--runtime-card-padding-x', '11px'],
        ['--runtime-card-gap', '12px'],
      ],
    },
  ],
  'runtime-card-value-scale': [
    {
      label: 'Target',
      values: [
        ['--runtime-card-value-font-size', 'var(--type-metric-value)'],
        ['--runtime-card-value-margin-top', '5px'],
      ],
    },
    {
      label: 'Small',
      values: [
        ['--runtime-card-value-font-size', '17px'],
        ['--runtime-card-value-margin-top', '4px'],
      ],
    },
    {
      label: 'Large',
      values: [
        ['--runtime-card-value-font-size', '22px'],
        ['--runtime-card-value-margin-top', '6px'],
      ],
    },
  ],
  'runtime-card-sparkline-style': [
    {
      label: 'Target',
      values: [
        ['--runtime-sparkline-height', '20px'],
        ['--runtime-sparkline-opacity', '0.88'],
        ['--runtime-sparkline-stroke-width', '2'],
      ],
    },
    {
      label: 'Quiet',
      values: [
        ['--runtime-sparkline-height', '18px'],
        ['--runtime-sparkline-opacity', '0.62'],
        ['--runtime-sparkline-stroke-width', '1.35'],
      ],
    },
    {
      label: 'Bold',
      values: [
        ['--runtime-sparkline-height', '24px'],
        ['--runtime-sparkline-opacity', '1'],
        ['--runtime-sparkline-stroke-width', '2.4'],
      ],
    },
  ],
  'system-status-strip-density': [
    {
      label: 'Target',
      values: [
        ['--status-strip-min-height', '56px'],
        ['--status-strip-item-padding-y', '7px'],
        ['--status-strip-item-padding-x', '12px'],
        ['--status-strip-item-gap', '3px'],
        ['--status-strip-value-font-size', '13px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--status-strip-min-height', '48px'],
        ['--status-strip-item-padding-y', '5px'],
        ['--status-strip-item-padding-x', '10px'],
        ['--status-strip-item-gap', '2px'],
        ['--status-strip-value-font-size', '12px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--status-strip-min-height', '66px'],
        ['--status-strip-item-padding-y', '9px'],
        ['--status-strip-item-padding-x', '15px'],
        ['--status-strip-item-gap', '5px'],
        ['--status-strip-value-font-size', '15px'],
      ],
    },
  ],
  'system-status-item-min-width': [
    { label: 'Target', values: [['--status-strip-item-min-width', '134px']] },
    { label: 'Narrow', values: [['--status-strip-item-min-width', '118px']] },
    { label: 'Wide', values: [['--status-strip-item-min-width', '154px']] },
  ],
  'system-status-progress-style': [
    {
      label: 'Target',
      values: [
        ['--status-progress-track-height', '3px'],
        ['--status-progress-track-radius', '999px'],
      ],
    },
    {
      label: 'Slim',
      values: [
        ['--status-progress-track-height', '2px'],
        ['--status-progress-track-radius', '999px'],
      ],
    },
    {
      label: 'Bold',
      values: [
        ['--status-progress-track-height', '5px'],
        ['--status-progress-track-radius', '6px'],
      ],
    },
  ],
  'system-status-alert-chip-density': [
    {
      label: 'Target',
      values: [
        ['--status-alert-chip-gap', '5px'],
        ['--status-alert-chip-icon-size', '18px'],
        ['--status-alert-chip-font-size', '10px'],
        ['--status-alert-chip-group-gap', '14px'],
      ],
    },
    {
      label: 'Compact',
      values: [
        ['--status-alert-chip-gap', '3px'],
        ['--status-alert-chip-icon-size', '15px'],
        ['--status-alert-chip-font-size', '9px'],
        ['--status-alert-chip-group-gap', '9px'],
      ],
    },
    {
      label: 'Comfortable',
      values: [
        ['--status-alert-chip-gap', '7px'],
        ['--status-alert-chip-icon-size', '21px'],
        ['--status-alert-chip-font-size', '11px'],
        ['--status-alert-chip-group-gap', '18px'],
      ],
    },
  ],
};

export function controlPreviewPresets(
  group: VisibleControlGroup,
  controlId: string,
): ControlPreviewRequest[] {
  const presets = CONTROL_PRESETS[controlId] ?? [];
  return presets.map(preset => ({
    nodeId: group.nodeId,
    controlId,
    label: preset.label,
    operations: preset.values.map(
      ([property, value], index): PreviewOperation => ({
        id: `control-${group.nodeId}-${controlId}-${preset.label.toLowerCase()}-${index}`,
        kind: 'css-variable',
        nodeId: group.nodeId,
        property,
        value,
      }),
    ),
  }));
}

export function firstControlPreviewPatch(group: VisibleControlGroup) {
  for (const control of group.controls) {
    const [preset] = controlPreviewPresets(group, control.id);
    if (!preset) continue;
    return {
      controlId: control.id,
      label: preset.label,
      operations: preset.operations
        .map(operation => ({
          kind: operation.kind === 'attribute-toggle' ? ('attribute' as const) : operation.kind,
          name: operation.property ?? operation.value ?? operation.id,
          value: operation.value ?? '',
        }))
        .filter(operation => operation.name && operation.value),
    };
  }
  return null;
}

export function previewTargetSelector(nodeId: string) {
  return `[data-component='${nodeId}']`;
}
