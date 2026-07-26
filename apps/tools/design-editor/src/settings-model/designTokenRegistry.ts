import type { DesignPropertyValue } from './designPropertyTypes';

export type DesignTokenOption = {
  label: string;
  value: string;
  resolvedValue: DesignPropertyValue;
};

export const SURFACE_COLOR_TOKENS: DesignTokenOption[] = [
  {
    label: 'Canvas surface',
    value: 'surface.canvas',
    resolvedValue: { type: 'color', value: '#f5f8fb' },
  },
  {
    label: 'Panel surface',
    value: 'surface.panel',
    resolvedValue: { type: 'color', value: '#ffffff' },
  },
  {
    label: 'Soft panel',
    value: 'surface.soft-panel',
    resolvedValue: { type: 'color', value: '#fafbfd' },
  },
  {
    label: 'Selected surface',
    value: 'surface.selected',
    resolvedValue: { type: 'color', value: '#fff8f8' },
  },
];

export const TYPOGRAPHY_SIZE_TOKENS: DesignTokenOption[] = [
  {
    label: 'Table compact',
    value: 'typography.table.compact',
    resolvedValue: { type: 'number', value: 9, unit: 'px' },
  },
  {
    label: 'Table default',
    value: 'typography.table.default',
    resolvedValue: { type: 'number', value: 10, unit: 'px' },
  },
  {
    label: 'Table comfortable',
    value: 'typography.table.comfortable',
    resolvedValue: { type: 'number', value: 11, unit: 'px' },
  },
];

export const EFFECT_SHADOW_TOKENS: DesignTokenOption[] = [
  {
    label: 'Flat',
    value: 'effect.shadow.flat',
    resolvedValue: { type: 'shadow', x: 0, y: 0, blur: 0, spread: 0, color: '#1b2e42', opacity: 0 },
  },
  {
    label: 'Panel shadow',
    value: 'effect.shadow.panel',
    resolvedValue: {
      type: 'shadow',
      x: 0,
      y: 5,
      blur: 14,
      spread: 0,
      color: '#142337',
      opacity: 2.2,
    },
  },
  {
    label: 'Raised',
    value: 'effect.shadow.raised',
    resolvedValue: {
      type: 'shadow',
      x: 0,
      y: 12,
      blur: 28,
      spread: 0,
      color: '#142337',
      opacity: 9,
    },
  },
];

export const LAYOUT_SPACING_TOKENS: DesignTokenOption[] = [
  {
    label: 'Tight cells',
    value: 'layout.table.cell.tight',
    resolvedValue: { type: 'number', value: 5, unit: 'px' },
  },
  {
    label: 'Target cells',
    value: 'layout.table.cell.target',
    resolvedValue: { type: 'number', value: 8, unit: 'px' },
  },
  {
    label: 'Open cells',
    value: 'layout.table.cell.open',
    resolvedValue: { type: 'number', value: 11, unit: 'px' },
  },
];

export function tokenOptionByValue(options: DesignTokenOption[], value: string) {
  return options.find(option => option.value === value);
}

export function resolvedTokenValue(
  options: Array<{ value: string; resolvedValue?: DesignPropertyValue }>,
  value: string,
) {
  return options.find(option => option.value === value)?.resolvedValue;
}
