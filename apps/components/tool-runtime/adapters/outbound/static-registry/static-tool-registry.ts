import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';
import type { ToolRegistryPort } from '../../../application/ports/outbound/tool-registry-port.js';
import { agentRuntimeObserverSurface } from './agent-runtime-observer-surface.js';
import { designEditorTool } from './design-editor-tool.js';

export function createStaticToolRegistry(): ToolRegistryPort {
  const tools: ToolDescriptor[] = [designEditorTool];
  const surfaces: ToolSurfaceDescriptor[] = [agentRuntimeObserverSurface];

  return {
    listTools: () => [...tools],
    listSurfaces: () => [...surfaces],
  };
}
