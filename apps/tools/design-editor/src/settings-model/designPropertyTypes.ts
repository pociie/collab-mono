export type DesignSelectionKind =
  | 'component'
  | 'container'
  | 'row'
  | 'cell'
  | 'text'
  | 'image'
  | 'icon'
  | 'state'
  | 'component-instance'
  | 'component-set'
  | 'unknown';

export type DesignCapability =
  | 'align'
  | 'resize'
  | 'auto-layout'
  | 'typography'
  | 'fill'
  | 'stroke'
  | 'radius'
  | 'effects'
  | 'variables-styles'
  | 'component-properties'
  | 'state-preview';

export type DesignPropertySection =
  | 'position-size'
  | 'auto-layout'
  | 'typography'
  | 'fill'
  | 'stroke'
  | 'radius'
  | 'effects'
  | 'variables-styles'
  | 'component-properties'
  | 'interaction-state';

export type DesignPropertyAvailability =
  | 'enabled'
  | 'preview-only'
  | 'source-mapping-required'
  | 'blocked';

export type NumericUnit = 'px' | '%' | 'rem' | 'deg' | '';

export type DesignPropertyValue =
  | { type: 'number'; value: number; unit?: NumericUnit }
  | { type: 'color'; value: string; opacity?: number; variableRef?: string }
  | {
      type: 'pair';
      first: number;
      second: number;
      unit: NumericUnit;
      firstLabel: string;
      secondLabel: string;
    }
  | { type: 'quad'; top: number; right: number; bottom: number; left: number; unit: 'px' }
  | {
      type: 'shadow';
      x: number;
      y: number;
      blur: number;
      spread: number;
      color: string;
      opacity: number;
    }
  | { type: 'select'; value: string }
  | { type: 'boolean'; value: boolean }
  | { type: 'gradient'; stops: Array<{ color: string; position: number }>; angle: number };

type BaseControl = {
  disabledReason?: string;
};

export type NumericControl = BaseControl & {
  kind: 'number';
  min?: number;
  max?: number;
  step?: number;
  unit?: NumericUnit;
};

export type ToggleControl = BaseControl & {
  kind: 'toggle';
};

export type SelectControl = BaseControl & {
  kind: 'select';
  options: Array<{ label: string; value: string }>;
};

export type SegmentedControl = BaseControl & {
  kind: 'segmented';
  options: Array<{ label: string; value: string }>;
  columns?: 2 | 3 | 4;
};

export type ColorControl = BaseControl & {
  kind: 'color';
  swatches?: string[];
};

export type QuadControl = BaseControl & {
  kind: 'quad';
  min?: number;
  max?: number;
  step?: number;
};

export type PairControl = BaseControl & {
  kind: 'pair';
  firstLabel: string;
  secondLabel: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: NumericUnit;
};

export type AlignmentMatrixControl = BaseControl & {
  kind: 'alignment-matrix';
};

export type ShadowControl = BaseControl & {
  kind: 'shadow';
};

export type GradientControl = BaseControl & {
  kind: 'gradient';
};

export type TokenPickerControl = BaseControl & {
  kind: 'token-picker';
  tokenType: 'color' | 'text' | 'effect' | 'layout' | 'number' | 'boolean';
  options: Array<{ label: string; value: string; resolvedValue?: DesignPropertyValue }>;
};

export type VariantPropertyControl = BaseControl & {
  kind: 'variant-property';
  options: Array<{ label: string; value: string }>;
};

export type DesignPropertyControl =
  | NumericControl
  | ToggleControl
  | SelectControl
  | SegmentedControl
  | ColorControl
  | PairControl
  | QuadControl
  | AlignmentMatrixControl
  | ShadowControl
  | GradientControl
  | TokenPickerControl
  | VariantPropertyControl;

export type PreviewAdapterBinding =
  | { kind: 'css-variable'; name: string }
  | { kind: 'inline-style'; property: string }
  | { kind: 'class-toggle'; className: string }
  | { kind: 'attribute'; name: string }
  | { kind: 'compound'; bindings: PreviewAdapterBinding[] };

export type SourceAdapterBinding = {
  kind: 'css-variable' | 'css-rule' | 'component-prop' | 'token-reference';
  targetFile?: string;
  tokenPath?: string;
  approvalRequired: true;
};

export type DesignProperty = {
  id: string;
  label: string;
  section: DesignPropertySection;
  control: DesignPropertyControl;
  target: {
    nodeId: string;
    selector: string;
    selectionKinds: DesignSelectionKind[];
  };
  defaultValue: DesignPropertyValue;
  previewAdapter: PreviewAdapterBinding;
  sourceAdapter?: SourceAdapterBinding;
  availability: DesignPropertyAvailability;
  hiddenByDefault?: boolean;
};

export type DesignSelection = {
  id: string;
  nodeId: string;
  selector: string;
  kind: DesignSelectionKind;
  displayName: string;
  capabilities: DesignCapability[];
  editScope: 'preview-only' | 'source-mappable' | 'approval-required' | 'blocked';
  dynamicDataPolicy: 'preserve-runtime-values' | 'static-copy-editable' | 'mixed';
};

export type DesignPropertyValues = Record<string, DesignPropertyValue>;
