import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';

export function listCompatibleSurfaces(
  tool: ToolDescriptor,
  surfaces: ToolSurfaceDescriptor[],
): ToolSurfaceDescriptor[] {
  const requiredCapabilities = tool.requiredInterfaces.map(item => item.capability);
  if (requiredCapabilities.length === 0) return [];
  return surfaces.filter(surface => (
    requiredCapabilities.every(capability => (
      surface.providedInterfaces.some(provided => provided.capability === capability)
    ))
  ));
}
