export type PreviewCapability =
  | 'design-preview-host'
  | 'selectable-elements'
  | 'preview-operation-apply'
  | 'drop-zone-hit-test'
  | 'component-recipe-report'
  | 'component-recipe-state-preview'
  | 'editable-design-model'
  | 'source-apply-approval';

export type PreviewInterfaceDescriptor = {
  id: PreviewCapability;
  label: string;
  description: string;
};
