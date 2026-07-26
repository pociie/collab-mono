import type { VisibleControlGroup } from '../mcp/toolTypes';
import type { EditableElementKind, EditableElementTarget } from '../anatomy/anatomyTypes';
import type { ControlPreviewRequest, PreviewOperation } from '../preview/previewMessages';
import { MODULE_PRIORITY_DESIGN_PROPERTIES } from './modulePriorityPropertyRegistry';
import { INVESTIGATION_PANEL_DESIGN_PROPERTIES } from './investigationPanelPropertyRegistry';
import { OPERATIONAL_PANEL_DESIGN_PROPERTIES } from './operationalPanelPropertyRegistry';
import { RUNTIME_RISK_DESIGN_PROPERTIES } from './runtimeRiskPropertyRegistry';
import { resolvedTokenValue } from './designTokenRegistry';
import type {
  DesignProperty,
  DesignPropertySection,
  DesignPropertyValue,
  DesignPropertyValues,
  DesignSelection,
  DesignSelectionKind,
  PreviewAdapterBinding,
} from './designPropertyTypes';
import { FIGMA_PROPERTY_SECTION_ORDER } from './figmaPropertySections';

const ALL_PROPERTIES = [
  ...MODULE_PRIORITY_DESIGN_PROPERTIES,
  ...RUNTIME_RISK_DESIGN_PROPERTIES,
  ...INVESTIGATION_PANEL_DESIGN_PROPERTIES,
  ...OPERATIONAL_PANEL_DESIGN_PROPERTIES,
];

const FILL_PRESET_VALUES: Record<string, string> = {
  'option-e': 'var(--module-table-selected-row-tone-option-bg)',
  quiet: 'var(--module-table-selected-row-tone-quiet-bg)',
  warm: 'var(--module-table-selected-row-tone-strong-bg)',
};

export function designSelectionFromGroup(
  group: VisibleControlGroup | null,
  displayName?: string,
): DesignSelection | null {
  if (!group) return null;
  return {
    id: `${group.nodeId}/selection`,
    nodeId: group.nodeId,
    selector: `[data-component='${group.nodeId}']`,
    kind: 'component',
    displayName: displayName ?? group.label,
    capabilities: [
      'align',
      'resize',
      'auto-layout',
      'typography',
      'fill',
      'stroke',
      'radius',
      'effects',
      'variables-styles',
      'component-properties',
      'state-preview',
    ],
    editScope: 'approval-required',
    dynamicDataPolicy: 'preserve-runtime-values',
  };
}

export function designSelectionFromTarget(
  group: VisibleControlGroup | null,
  target: EditableElementTarget | null | undefined,
  displayName?: string,
): DesignSelection | null {
  if (!group) return null;
  if (!target) return designSelectionFromGroup(group, displayName);
  const kind = selectionKindFromElementKind(target.kind);
  const publicName = displayName ?? group.label;
  return {
    id: target.id,
    nodeId: target.nodeId,
    selector: target.selector,
    kind,
    displayName: kind === 'component' ? publicName : `${publicName} · ${selectionKindLabel(kind)}`,
    capabilities: capabilitiesForTarget(target),
    editScope:
      target.status === 'blocked'
        ? 'blocked'
        : target.sourceScope?.length
          ? 'approval-required'
          : 'preview-only',
    dynamicDataPolicy:
      target.dynamicDataPolicy === 'static-design-copy-only'
        ? 'static-copy-editable'
        : 'preserve-runtime-values',
  };
}

function selectionKindFromElementKind(kind: EditableElementKind): DesignSelectionKind {
  if (kind === 'root') return 'component';
  if (kind === 'slot' || kind === 'chart' || kind === 'action') return 'cell';
  return kind;
}

function capabilitiesForTarget(target: EditableElementTarget): DesignSelection['capabilities'] {
  const capabilities = new Set<DesignSelection['capabilities'][number]>();
  if (target.editableActions.includes('resize')) {
    capabilities.add('resize');
    capabilities.add('align');
  }
  if (target.editableActions.includes('style')) {
    capabilities.add('fill');
    capabilities.add('stroke');
    capabilities.add('effects');
  }
  if (
    target.kind === 'root' ||
    target.kind === 'container' ||
    target.kind === 'row' ||
    target.kind === 'cell'
  ) {
    capabilities.add('auto-layout');
    capabilities.add('radius');
  }
  if (target.kind === 'text' || target.kind === 'cell') {
    capabilities.add('typography');
  }
  if (target.kind === 'state' || target.editableActions.includes('visibility')) {
    capabilities.add('state-preview');
    capabilities.add('component-properties');
  }
  capabilities.add('variables-styles');
  return [...capabilities];
}

export function designPropertiesForSelection(
  selection: DesignSelection | null,
  includeHidden = false,
) {
  if (!selection) return [];
  return ALL_PROPERTIES.filter(
    property =>
      property.target.nodeId === selection.nodeId &&
      property.target.selectionKinds.includes(selection.kind) &&
      sectionAllowedForSelection(property.section, selection) &&
      (includeHidden || isDefaultVisibleProperty(property)),
  );
}

function isDefaultVisibleProperty(property: DesignProperty) {
  return !property.hiddenByDefault && property.availability !== 'source-mapping-required';
}

function sectionAllowedForSelection(section: DesignPropertySection, selection: DesignSelection) {
  if (section === 'position-size')
    return selection.capabilities.includes('resize') || selection.kind === 'component';
  if (section === 'auto-layout') return selection.capabilities.includes('auto-layout');
  if (section === 'typography')
    return selection.capabilities.includes('typography') || selection.kind === 'component';
  if (section === 'fill') return selection.capabilities.includes('fill');
  if (section === 'stroke') return selection.capabilities.includes('stroke');
  if (section === 'radius') return selection.capabilities.includes('radius');
  if (section === 'effects') return selection.capabilities.includes('effects');
  if (section === 'variables-styles') return selection.capabilities.includes('variables-styles');
  if (section === 'component-properties')
    return (
      selection.capabilities.includes('component-properties') || selection.kind === 'component'
    );
  if (section === 'interaction-state')
    return selection.capabilities.includes('state-preview') || selection.kind === 'component';
  return true;
}

export function defaultDesignPropertyValues(properties: DesignProperty[]): DesignPropertyValues {
  return Object.fromEntries(properties.map(property => [property.id, property.defaultValue]));
}

export function groupDesignProperties(properties: DesignProperty[]) {
  const groups = new Map<DesignPropertySection, DesignProperty[]>();
  for (const property of properties) {
    groups.set(property.section, [...(groups.get(property.section) ?? []), property]);
  }
  return FIGMA_PROPERTY_SECTION_ORDER.map(
    section => [section, groups.get(section) ?? []] as const,
  ).filter(([, sectionProperties]) => sectionProperties.length > 0);
}

export function buildDesignPropertyPreviewRequest(
  selection: DesignSelection,
  properties: DesignProperty[],
  values: DesignPropertyValues,
): ControlPreviewRequest {
  return {
    nodeId: selection.nodeId,
    controlId: 'figma-design-settings',
    label: 'Design settings',
    operations: properties.flatMap((property, propertyIndex) =>
      previewOperationsForProperty(
        property,
        values[property.id] ?? property.defaultValue,
        propertyIndex,
      ),
    ),
  };
}

export function updateDesignPropertyValuesForChange(
  _properties: DesignProperty[],
  values: DesignPropertyValues,
  property: DesignProperty,
  nextValue: DesignPropertyValue,
): DesignPropertyValues {
  const nextValues = { ...values, [property.id]: nextValue };
  if (moduleDensityPresetConflicts.has(property.id)) {
    nextValues['module-component-density'] = { type: 'select', value: 'custom' };
  }
  const tokenConflict = moduleTokenPresetConflicts[property.id];
  if (tokenConflict) {
    nextValues[tokenConflict] = { type: 'select', value: 'custom' };
  }
  if (property.id !== 'module-position-size' || nextValue.type !== 'pair') return nextValues;

  const lockRatio = values['module-position-lock-ratio'];
  if (lockRatio?.type !== 'boolean' || !lockRatio.value) return nextValues;

  const currentValue = values[property.id] ?? property.defaultValue;
  if (currentValue.type !== 'pair') return nextValues;

  const defaultRatio =
    property.defaultValue.type === 'pair' && property.defaultValue.second !== 0
      ? property.defaultValue.first / property.defaultValue.second
      : 1;
  if (!Number.isFinite(defaultRatio) || defaultRatio <= 0) return nextValues;

  const widthChanged = nextValue.first !== currentValue.first;
  const heightChanged = nextValue.second !== currentValue.second;

  if (widthChanged && !heightChanged) {
    return {
      ...nextValues,
      [property.id]: {
        ...nextValue,
        second: roundDimension(nextValue.first / defaultRatio),
      },
    };
  }
  if (heightChanged && !widthChanged) {
    return {
      ...nextValues,
      [property.id]: {
        ...nextValue,
        first: roundDimension(nextValue.second * defaultRatio),
      },
    };
  }

  return nextValues;
}

function roundDimension(value: number) {
  return Math.round(value * 10) / 10;
}

const moduleDensityPresetConflicts = new Set([
  'module-auto-layout-row-height',
  'module-auto-layout-cell-padding',
  'module-typography-header-size',
  'module-typography-body-size',
  'module-token-type-size',
  'module-token-cell-spacing',
]);

const moduleTokenPresetConflicts: Record<string, string> = {
  'module-auto-layout-alignment': 'module-typography-text-align',
  'module-auto-layout-cell-padding': 'module-token-cell-spacing',
  'module-typography-header-size': 'module-token-type-size',
  'module-typography-body-size': 'module-token-type-size',
};

function previewOperationsForProperty(
  property: DesignProperty,
  value: DesignPropertyValue,
  propertyIndex: number,
): PreviewOperation[] {
  const serialized = serializeDesignPropertyValue(property, value);
  return adapterBindings(property.previewAdapter).flatMap(
    (binding, bindingIndex): PreviewOperation[] => {
      const id = `design-${property.target.nodeId}-${propertyIndex}-${bindingIndex}`;
      const serializedValue = serialized[bindingIndex] ?? serialized[0];
      if (
        serializedValue === '' &&
        (binding.kind === 'css-variable' || binding.kind === 'inline-style')
      ) {
        return [];
      }
      if (binding.kind === 'css-variable') {
        return [
          {
            id,
            kind: 'css-variable',
            nodeId: property.target.nodeId,
            selector: property.target.selector,
            property: binding.name,
            value: serializedValue,
            sourceBinding: property.sourceAdapter,
          },
        ];
      }
      if (binding.kind === 'inline-style') {
        return [
          {
            id,
            kind: 'inline-style',
            nodeId: property.target.nodeId,
            selector: property.target.selector,
            property: binding.property,
            value: serializedValue,
            sourceBinding: property.sourceAdapter,
          },
        ];
      }
      if (binding.kind === 'class-toggle') {
        return [
          {
            id,
            kind: 'class-toggle',
            nodeId: property.target.nodeId,
            selector: property.target.selector,
            value: binding.className,
            enabled: value.type === 'boolean' ? value.value : true,
            sourceBinding: property.sourceAdapter,
          },
        ];
      }
      return [
        {
          id,
          kind: 'attribute-toggle',
          nodeId: property.target.nodeId,
          selector: property.target.selector,
          property: binding.name,
          value: serializedValue,
          enabled: value.type === 'boolean' ? attributeToggleEnabled(property, value.value) : true,
          sourceBinding: property.sourceAdapter,
        },
      ];
    },
  );
}

function attributeToggleEnabled(property: DesignProperty, value: boolean) {
  if (property.id === 'module-fill-visible') return true;
  return value;
}

function adapterBindings(
  binding: PreviewAdapterBinding,
): Exclude<PreviewAdapterBinding, { kind: 'compound' }>[] {
  if (binding.kind !== 'compound') return [binding];
  return binding.bindings.flatMap(adapterBindings);
}

export function serializeDesignPropertyValue(
  property: DesignProperty,
  value: DesignPropertyValue,
): string[] {
  if (property.control.kind === 'token-picker' && value.type === 'select') {
    if (value.value === 'custom') return [''];
    const resolved = resolvedTokenValue(property.control.options, value.value);
    return resolved
      ? serializeDesignPropertyValue(
          { ...property, control: { kind: 'select', options: [] } },
          resolved,
        )
      : [value.value];
  }
  if (property.id === 'module-position-rotation' && value.type === 'number') {
    return [`${value.value}${value.unit ?? 'deg'}`];
  }
  if (property.id === 'module-stroke-dash-gap' && value.type === 'pair') {
    const dash = `${value.first}${value.unit}`;
    const gap = `${value.second}${value.unit}`;
    const style = value.first <= 0 ? 'solid' : value.first <= value.second ? 'dotted' : 'dashed';
    const pattern = value.first > 0 && value.second > 0 ? 'custom' : 'solid';
    return [dash, gap, style, pattern];
  }
  if (property.id === 'module-component-density' && value.type === 'select') {
    if (value.value === 'compact') return ['compact', '28px', '5px', '9px', '7.5px'];
    if (value.value === 'comfortable') return ['comfortable', '40px', '9px', '11px', '8.5px'];
    if (value.value === 'custom') return ['custom', '', '', '', ''];
    return ['default', '34px', '7px', '10px', '8px'];
  }
  if (
    property.id === 'module-typography-text-align' &&
    value.type === 'select' &&
    value.value === 'custom'
  ) {
    return [''];
  }
  if (property.id === 'module-typography-truncation' && value.type === 'select') {
    if (value.value === 'wrap') return ['normal', 'clip'];
    if (value.value === 'clip') return ['nowrap', 'clip'];
    return ['nowrap', 'ellipsis'];
  }
  if (property.id === 'module-fill-selected-row' && value.type === 'select') {
    return [FILL_PRESET_VALUES[value.value] ?? FILL_PRESET_VALUES['option-e']];
  }
  if (
    (property.id === 'module-radius-panel' ||
      property.id === 'runtime-radius-panel' ||
      property.id === 'selected-detail-radius-panel' ||
      property.id === 'evidence-timeline-radius-list' ||
      property.id === 'correlation-radius-panel' ||
      property.id === 'status-strip-radius-panel') &&
    value.type === 'quad'
  ) {
    return [
      `${value.top}${value.unit} ${value.right}${value.unit} ${value.bottom}${value.unit} ${value.left}${value.unit}`,
    ];
  }
  if (
    (property.id === 'module-effects-opacity' ||
      property.id === 'module-fill-opacity' ||
      property.id === 'runtime-fill-opacity' ||
      property.id === 'runtime-effects-opacity' ||
      property.id === 'correlation-stroke-grid-opacity' ||
      property.id === 'correlation-effects-point-scale') &&
    value.type === 'number'
  ) {
    return [String(Math.max(0, Math.min(1, value.value / 100)))];
  }
  if (value.type === 'number') return [`${value.value}${value.unit ?? ''}`];
  if (value.type === 'color') return [value.value];
  if (value.type === 'boolean') return [String(value.value)];
  if (value.type === 'select') return [value.value];
  if (value.type === 'pair') {
    return [
      `${value.first}${value.unit}`,
      `${value.second}${value.unit}`,
      `${value.first}${value.unit} ${value.second}${value.unit}`,
    ];
  }
  if (value.type === 'quad') {
    const horizontal = `${Math.round((value.left + value.right) / 2)}${value.unit}`;
    const vertical = `${Math.round((value.top + value.bottom) / 2)}${value.unit}`;
    return [
      vertical,
      horizontal,
      `${value.top}${value.unit} ${value.right}${value.unit} ${value.bottom}${value.unit} ${value.left}${value.unit}`,
    ];
  }
  if (value.type === 'shadow') {
    return [
      `${value.x}px ${value.y}px ${value.blur}px ${value.spread}px ${hexToRgba(value.color, value.opacity)}`,
    ];
  }
  if (value.type === 'gradient') {
    const stops = value.stops.map(stop => `${stop.color} ${stop.position}%`).join(', ');
    return [`linear-gradient(${value.angle}deg, ${stops})`];
  }
  return [''];
}

function hexToRgba(hex: string, opacity: number) {
  const normalized = hex.replace('#', '');
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  const alpha = Math.max(0, Math.min(1, opacity / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function updateDesignPropertyValue(
  current: DesignPropertyValue,
  next: string | number | boolean | Partial<DesignPropertyValue>,
): DesignPropertyValue {
  if (current.type === 'number') {
    return { ...current, value: Number(next) };
  }
  if (current.type === 'color') {
    return { ...current, value: String(next) };
  }
  if (current.type === 'select') {
    return { ...current, value: String(next) };
  }
  if (current.type === 'boolean') {
    return { ...current, value: Boolean(next) };
  }
  if (current.type === 'pair' && typeof next === 'object') {
    const partial = next as Partial<Extract<DesignPropertyValue, { type: 'pair' }>>;
    return { ...current, ...partial, type: 'pair' };
  }
  if (typeof next === 'object') {
    return { ...current, ...next } as DesignPropertyValue;
  }
  return current;
}

export function propertyValueDisplay(value: DesignPropertyValue) {
  if (value.type === 'number') return `${value.value}${value.unit ?? ''}`;
  if (value.type === 'color') return value.value;
  if (value.type === 'select') return value.value;
  if (value.type === 'boolean') return value.value ? 'On' : 'Off';
  if (value.type === 'pair') return `${value.first}/${value.second}${value.unit}`;
  if (value.type === 'quad')
    return `${value.top}/${value.right}/${value.bottom}/${value.left}${value.unit}`;
  if (value.type === 'shadow') return `${value.x}, ${value.y}, ${value.blur}, ${value.spread}`;
  if (value.type === 'gradient') return `${value.stops.length} stops`;
  return '';
}

export function selectionKindLabel(kind: DesignSelectionKind) {
  return kind
    .split('-')
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join(' ');
}
