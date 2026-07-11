import type { ToolBinding } from '../../../domain/tool-binding/index.js';

export type ToolBindingStorePort = {
  listBindings(): ToolBinding[];
  saveBinding(binding: ToolBinding): void;
  deleteBinding(input: { toolId: string; surfaceId?: string }): void;
};
