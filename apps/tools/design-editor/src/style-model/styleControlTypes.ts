export type StyleControlGroup =
  | 'position-size'
  | 'auto-layout'
  | 'spacing'
  | 'typography'
  | 'fill'
  | 'stroke'
  | 'radius'
  | 'effects'
  | 'state'
  | 'component-properties'
  | 'variables-styles'
  | 'data-visualization';

export type StyleValueType =
  | 'length'
  | 'number'
  | 'color'
  | 'opacity'
  | 'select'
  | 'toggle'
  | 'shadow'
  | 'border'
  | 'radius'
  | 'composite';

export type EditableStyleControl = {
  id: string;
  nodeId: string;
  targetSelector: string;
  label: string;
  group: StyleControlGroup;
  cssVariable: string;
  valueType: StyleValueType;
  defaultValue: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: 'px' | 'rem' | '%' | '';
  options?: Array<{ label: string; value: string }>;
  sourceAdapter?: string;
};

export type StyleControlValues = Record<string, string>;
