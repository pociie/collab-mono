export type PreviewCapability =
  | 'design-preview-host'
  | 'selectable-elements'
  | 'preview-operation-apply'
  | 'editable-design-model'
  | 'source-apply-approval';

export type PreviewInterfaceDescriptor = {
  id: PreviewCapability;
  label: string;
  description: string;
};
