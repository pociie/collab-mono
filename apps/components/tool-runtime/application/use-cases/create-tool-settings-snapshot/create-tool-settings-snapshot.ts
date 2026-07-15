import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import {
  createToolSettingsSnapshot,
  type ToolSettingsFieldManifest,
  type ToolSettingsSnapshot,
} from '../../../domain/tool-settings/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';
import { createDefaultServiceConfigs } from '../resolve-tool-service-readiness/resolve-tool-service-readiness.js';

export function createDefaultToolSettingsSnapshot(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
): ToolSettingsSnapshot {
  let snapshot = createToolSettingsSnapshot({
    toolId: tool.id,
    surfaceId: surface?.id,
    appId: surface?.appId,
    services: createDefaultServiceConfigs(tool, surface),
  });

  for (const field of [
    ...fieldsForTool(tool),
    ...fieldsForSurface(surface),
  ]) {
    if (field.defaultValue === undefined) continue;
    snapshot = applyDefaultValue(snapshot, field);
  }

  return snapshot;
}

function fieldsForTool(tool: ToolDescriptor): ToolSettingsFieldManifest[] {
  return tool.settings?.sections.flatMap(section => section.fields) ?? [];
}

function fieldsForSurface(surface: ToolSurfaceDescriptor | undefined): ToolSettingsFieldManifest[] {
  return surface?.settings?.sections.flatMap(section => section.fields) ?? [];
}

function applyDefaultValue(
  snapshot: ToolSettingsSnapshot,
  field: ToolSettingsFieldManifest,
): ToolSettingsSnapshot {
  const nextSnapshot: ToolSettingsSnapshot = {
    ...snapshot,
    launch: { ...snapshot.launch },
    designEditor: { ...snapshot.designEditor },
  };
  const value = field.defaultValue;
  if (field.mapsTo === 'launch.toolBaseUrl') nextSnapshot.launch.toolBaseUrl = value == null ? null : String(value);
  if (field.mapsTo === 'launch.previewUrl') nextSnapshot.launch.previewUrl = value == null ? null : String(value);
  if (field.mapsTo === 'launch.workspaceRoot') nextSnapshot.launch.workspaceRoot = value == null ? null : String(value);
  if (field.mapsTo === 'launch.runId') nextSnapshot.launch.runId = value == null ? null : String(value);
  if (field.mapsTo === 'launch.diagnostics') nextSnapshot.launch.diagnostics = Boolean(value);

  const designEditor = nextSnapshot.designEditor ?? {};
  nextSnapshot.designEditor = designEditor;
  if (field.mapsTo === 'designEditor.selectedNodeId') designEditor.selectedNodeId = value == null ? null : String(value);
  if (field.mapsTo === 'designEditor.selectedTargetId') designEditor.selectedTargetId = value == null ? null : String(value);
  if (field.mapsTo === 'designEditor.selectedSelector') designEditor.selectedSelector = value == null ? null : String(value);
  if (field.mapsTo === 'designEditor.viewportId') designEditor.viewportId = value == null ? null : String(value);
  if (field.mapsTo === 'designEditor.interactionMode') {
    designEditor.interactionMode = normalizeDesignEditorInteractionMode(value);
  }
  return nextSnapshot;
}

function normalizeDesignEditorInteractionMode(value: unknown) {
  if (value === 'use-product') return 'use-product';
  if (value === 'edit-elements') return 'edit-elements';
  return 'select';
}
