import type { EditableElementTarget } from '../anatomy/anatomyTypes';
import type { ControlPreviewRequest, PreviewOperation } from '../preview/previewMessages';

export type LayoutCapabilityId = 'width' | 'min-width' | 'max-height';

export type LayoutCapability = {
  id: LayoutCapabilityId;
  label: string;
  property: 'width' | 'min-width' | 'max-height';
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: 'px';
  constraints: string[];
};

const DEFAULT_LAYOUT_CAPABILITIES: Record<LayoutCapabilityId, LayoutCapability> = {
  width: {
    id: 'width',
    label: 'Width',
    property: 'width',
    min: 520,
    max: 1120,
    step: 20,
    defaultValue: 710,
    unit: 'px',
    constraints: [
      'Preview-only inline width on the selected element.',
      'Source apply requires responsive width review.',
    ],
  },
  'min-width': {
    id: 'min-width',
    label: 'Minimum width',
    property: 'min-width',
    min: 720,
    max: 1180,
    step: 20,
    defaultValue: 980,
    unit: 'px',
    constraints: [
      'Useful for table/grid targets with horizontal overflow.',
      'Source apply should prefer CSS variables where available.',
    ],
  },
  'max-height': {
    id: 'max-height',
    label: 'Maximum height',
    property: 'max-height',
    min: 160,
    max: 560,
    step: 20,
    defaultValue: 320,
    unit: 'px',
    constraints: [
      'Preview-only height constraint.',
      'Overflow behavior must remain visible or scrollable.',
    ],
  },
};

export function layoutCapabilitiesForTarget(
  target: EditableElementTarget,
  capabilityIds: string[],
) {
  if (!target.editableActions.includes('resize')) return [];
  return capabilityIds
    .map(id => DEFAULT_LAYOUT_CAPABILITIES[id as LayoutCapabilityId])
    .filter((capability): capability is LayoutCapability => Boolean(capability));
}

export function buildLayoutPreviewRequest(
  target: EditableElementTarget,
  capabilities: LayoutCapability[],
  values: Record<string, number>,
): ControlPreviewRequest {
  return {
    nodeId: target.nodeId,
    controlId: `layout-resize-${target.id}`,
    label: `${target.label} layout resize`,
    operations: capabilities.map(
      (capability, index): PreviewOperation => ({
        id: `layout-${target.id}-${capability.id}-${index}`,
        kind: 'inline-style',
        nodeId: target.nodeId,
        selector: target.selector,
        property: capability.property,
        value: `${values[capability.id] ?? capability.defaultValue}${capability.unit}`,
      }),
    ),
  };
}

export function defaultLayoutValues(capabilities: LayoutCapability[]) {
  return Object.fromEntries(
    capabilities.map(capability => [capability.id, capability.defaultValue]),
  );
}
