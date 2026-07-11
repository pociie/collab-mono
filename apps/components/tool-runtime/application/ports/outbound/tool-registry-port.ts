import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';

export type ToolRegistryPort = {
  listTools(): ToolDescriptor[];
  listSurfaces(): ToolSurfaceDescriptor[];
};
