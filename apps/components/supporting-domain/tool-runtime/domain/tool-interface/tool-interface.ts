export type ToolInterfaceCapability =
  | 'design-preview-host'
  | 'selectable-elements'
  | 'preview-operation-apply'
  | 'editable-design-model'
  | 'source-apply-approval'
  | 'mcp-tool-call'
  | 'workspace-context';

export type ToolInterfaceRequirement = {
  id: string;
  label: string;
  capability: ToolInterfaceCapability;
  required: boolean;
};

export type ToolProvidedInterface = {
  id: string;
  label: string;
  capability: ToolInterfaceCapability;
  readyByDefault?: boolean;
};
