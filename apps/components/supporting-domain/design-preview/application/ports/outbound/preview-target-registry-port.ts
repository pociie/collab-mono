export type PreviewTargetRegistryPort = {
  editableNodeIds(): string[];
  resolveSelector(nodeId?: string, selector?: string, propertyId?: string): string | undefined;
};
