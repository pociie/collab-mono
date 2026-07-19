import type { VisibleControlGroup } from '../mcp/toolTypes';
import type { ControlPreviewRequest, PreviewOperation } from '../preview/previewMessages';
import type { EditableStyleControl, StyleControlValues } from './styleControlTypes';

const MODULE_PRIORITY_TARGET = "[data-component='module-priority-table']";

export const EDITABLE_STYLE_CONTROLS: EditableStyleControl[] = [
  {
    id: 'module-row-height',
    nodeId: 'module-priority-table',
    targetSelector: MODULE_PRIORITY_TARGET,
    label: 'Row height',
    group: 'spacing',
    cssVariable: '--module-table-row-height',
    valueType: 'length',
    defaultValue: '29px',
    min: 22,
    max: 40,
    step: 1,
    unit: 'px',
    sourceAdapter: 'module-priority-table-css',
  },
  {
    id: 'module-cell-padding-x',
    nodeId: 'module-priority-table',
    targetSelector: MODULE_PRIORITY_TARGET,
    label: 'Cell padding',
    group: 'auto-layout',
    cssVariable: '--module-table-cell-padding-x',
    valueType: 'length',
    defaultValue: '5px',
    min: 2,
    max: 14,
    step: 1,
    unit: 'px',
    sourceAdapter: 'module-priority-table-css',
  },
  {
    id: 'module-table-min-width-control',
    nodeId: 'module-priority-table',
    targetSelector: MODULE_PRIORITY_TARGET,
    label: 'Minimum table width',
    group: 'position-size',
    cssVariable: '--module-table-min-width',
    valueType: 'length',
    defaultValue: '980px',
    min: 720,
    max: 1120,
    step: 20,
    unit: 'px',
    sourceAdapter: 'module-priority-table-css',
  },
  {
    id: 'module-header-font-size',
    nodeId: 'module-priority-table',
    targetSelector: MODULE_PRIORITY_TARGET,
    label: 'Header font',
    group: 'typography',
    cssVariable: '--module-table-header-font-size',
    valueType: 'length',
    defaultValue: '8px',
    min: 7,
    max: 12,
    step: 0.5,
    unit: 'px',
    sourceAdapter: 'module-priority-table-css',
  },
  {
    id: 'module-body-font-size',
    nodeId: 'module-priority-table',
    targetSelector: MODULE_PRIORITY_TARGET,
    label: 'Body font',
    group: 'typography',
    cssVariable: '--module-table-body-font-size',
    valueType: 'length',
    defaultValue: '10px',
    min: 8,
    max: 13,
    step: 0.5,
    unit: 'px',
    sourceAdapter: 'module-priority-table-css',
  },
  {
    id: 'module-selected-border-color',
    nodeId: 'module-priority-table',
    targetSelector: MODULE_PRIORITY_TARGET,
    label: 'Selected border',
    group: 'stroke',
    cssVariable: '--module-table-selected-row-border-color',
    valueType: 'color',
    defaultValue: 'var(--module-table-selected-row-tone-option-border)',
    sourceAdapter: 'module-priority-table-css',
  },
  {
    id: 'module-selected-row-fill',
    nodeId: 'module-priority-table',
    targetSelector: MODULE_PRIORITY_TARGET,
    label: 'Selected row fill',
    group: 'fill',
    cssVariable: '--module-table-selected-row-bg',
    valueType: 'select',
    defaultValue: 'var(--module-table-selected-row-tone-option-bg)',
    options: [
      {
        label: 'Option E',
        value: 'var(--module-table-selected-row-tone-option-bg)',
      },
      {
        label: 'Quiet',
        value: 'var(--module-table-selected-row-tone-quiet-bg)',
      },
      {
        label: 'Warm',
        value: 'var(--module-table-selected-row-tone-strong-bg)',
      },
    ],
    sourceAdapter: 'module-priority-table-css',
  },
];

export function styleControlsForNode(nodeId?: string) {
  if (!nodeId) return [];
  return EDITABLE_STYLE_CONTROLS.filter(control => control.nodeId === nodeId);
}

export function defaultStyleControlValues(controls: EditableStyleControl[]): StyleControlValues {
  return Object.fromEntries(controls.map(control => [control.id, control.defaultValue]));
}

export function buildStylePreviewRequest(
  group: VisibleControlGroup,
  controls: EditableStyleControl[],
  values: StyleControlValues,
): ControlPreviewRequest {
  return {
    nodeId: group.nodeId,
    controlId: 'granular-style-controls',
    label: 'Live style controls',
    operations: controls.map(
      (control, index): PreviewOperation => ({
        id: `style-${group.nodeId}-${control.id}-${index}`,
        kind: 'css-variable',
        nodeId: group.nodeId,
        selector: control.targetSelector,
        property: control.cssVariable,
        value: values[control.id] ?? control.defaultValue,
      }),
    ),
  };
}

export function formatStyleValue(control: EditableStyleControl, numericValue: string) {
  if (control.valueType !== 'length' && control.valueType !== 'number') return numericValue;
  return `${numericValue}${control.unit ?? ''}`;
}

export function numericStyleValue(value: string) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? String(parsed) : '0';
}
