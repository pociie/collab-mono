import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolInterfaceCapability } from '../../../domain/tool-interface/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';

const ADAPTER_LABELS: Record<ToolInterfaceCapability, string> = {
  'design-preview-host': 'Preview host adapter',
  'selectable-elements': 'Selection adapter',
  'preview-operation-apply': 'Runtime preview adapter',
  'editable-design-model': 'Editable model adapter',
  'source-apply-approval': 'Source approval adapter',
  'mcp-tool-call': 'MCP adapter',
  'workspace-context': 'Workspace context adapter',
};

export function describeToolSurfaceAdapters(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor,
): string[] {
  const requiredCapabilities = [
    ...tool.requiredInterfaces,
    ...(tool.optionalInterfaces ?? []),
  ].map(item => item.capability);
  const providedCapabilities = new Set(surface.providedInterfaces.map(item => item.capability));
  return Array.from(new Set(requiredCapabilities))
    .filter(capability => providedCapabilities.has(capability))
    .map(capability => ADAPTER_LABELS[capability]);
}
