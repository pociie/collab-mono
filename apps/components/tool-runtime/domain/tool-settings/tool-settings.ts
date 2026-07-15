export const TOOL_SETTINGS_SCHEMA_VERSION = 'collab-tool-settings/v1' as const;
export const TOOL_SETTINGS_BRIDGE_PROTOCOL = 'collab-tool-settings-bridge/v1' as const;

export type ToolSettingsLaunch = {
  toolBaseUrl?: string | null;
  previewUrl?: string | null;
  workspaceRoot?: string | null;
  runId?: string | null;
  diagnostics?: boolean | null;
};

export type ToolSettingsFieldKind =
  | 'text'
  | 'url'
  | 'path'
  | 'boolean'
  | 'select'
  | 'number';

export type ToolSettingsFieldOption = {
  label: string;
  value: string;
};

export type ToolSettingsFieldMapping =
  | 'launch.toolBaseUrl'
  | 'launch.previewUrl'
  | 'launch.workspaceRoot'
  | 'launch.runId'
  | 'launch.diagnostics'
  | 'designEditor.selectedNodeId'
  | 'designEditor.selectedTargetId'
  | 'designEditor.selectedSelector'
  | 'designEditor.viewportId'
  | 'designEditor.interactionMode';

export type ToolSettingsFieldManifest = {
  id: string;
  label: string;
  kind: ToolSettingsFieldKind;
  mapsTo: ToolSettingsFieldMapping;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number | boolean | null;
  options?: ToolSettingsFieldOption[];
};

export type ToolSettingsSectionManifest = {
  id: string;
  label: string;
  fields: ToolSettingsFieldManifest[];
};

export type ToolSettingsFormManifest = {
  schemaVersion: 'collab-tool-settings-form/v1';
  sections: ToolSettingsSectionManifest[];
};

export type ToolSettingsDesignEditor = {
  selectedNodeId?: string | null;
  selectedTargetId?: string | null;
  selectedSelector?: string | null;
  viewportId?: string | null;
  interactionMode?: 'select' | 'use-product' | 'edit-elements' | null;
};

export type ToolSettingsDesignValue = {
  nodeId: string;
  targetId?: string | null;
  selector?: string | null;
  propertyValues: Record<string, unknown>;
  updatedAt: string;
};

export type ToolServiceConfig = {
  serviceId: string;
  enabled: boolean;
  baseUrl?: string | null;
  rscEndpoint?: string | null;
  diagnostics?: boolean | null;
  updatedAt?: string;
};

export type ToolSettingsSnapshot = {
  schemaVersion: typeof TOOL_SETTINGS_SCHEMA_VERSION;
  toolId: string;
  surfaceId?: string;
  appId?: string;
  updatedAt: string;
  launch: ToolSettingsLaunch;
  services?: Record<string, ToolServiceConfig>;
  designEditor?: ToolSettingsDesignEditor;
  designValues?: Record<string, ToolSettingsDesignValue>;
};

export type ToolSettingsBridgeMessage =
  | {
    protocol: typeof TOOL_SETTINGS_BRIDGE_PROTOCOL;
    type: 'settings.read';
    identity: ToolSettingsIdentity;
  }
  | {
    protocol: typeof TOOL_SETTINGS_BRIDGE_PROTOCOL;
    type: 'settings.write';
    snapshot: ToolSettingsSnapshot;
  }
  | {
    protocol: typeof TOOL_SETTINGS_BRIDGE_PROTOCOL;
    type: 'settings.changed' | 'settings.response';
    snapshot: ToolSettingsSnapshot | null;
  };

export type ToolSettingsIdentity = {
  toolId: string;
  surfaceId?: string;
};

export function createToolSettingsSnapshot(input: {
  toolId: string;
  surfaceId?: string;
  appId?: string;
  launch?: ToolSettingsLaunch;
  services?: Record<string, ToolServiceConfig>;
  designEditor?: ToolSettingsDesignEditor;
  designValues?: Record<string, ToolSettingsDesignValue>;
  now?: Date;
}): ToolSettingsSnapshot {
  return {
    schemaVersion: TOOL_SETTINGS_SCHEMA_VERSION,
    toolId: input.toolId,
    surfaceId: input.surfaceId,
    appId: input.appId,
    updatedAt: (input.now ?? new Date()).toISOString(),
    launch: input.launch ?? {},
    services: input.services,
    designEditor: input.designEditor,
    designValues: input.designValues,
  };
}

export function toolSettingsStorageId(identity: ToolSettingsIdentity) {
  return `${identity.toolId}--${identity.surfaceId ?? 'global'}`;
}

export function encodeToolSettingsSnapshot(snapshot: ToolSettingsSnapshot) {
  return encodeURIComponent(JSON.stringify(snapshot));
}

export function decodeToolSettingsSnapshot(value: string | null | undefined): ToolSettingsSnapshot | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as Partial<ToolSettingsSnapshot>;
    if (parsed.schemaVersion !== TOOL_SETTINGS_SCHEMA_VERSION || !parsed.toolId) return null;
    return {
      schemaVersion: TOOL_SETTINGS_SCHEMA_VERSION,
      toolId: parsed.toolId,
      surfaceId: parsed.surfaceId,
      appId: parsed.appId,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      launch: parsed.launch ?? {},
      services: normalizeServiceConfigRecord(parsed.services),
      designEditor: parsed.designEditor,
      designValues: parsed.designValues,
    };
  } catch {
    return null;
  }
}

export function isToolSettingsSnapshot(value: unknown): value is ToolSettingsSnapshot {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ToolSettingsSnapshot>;
  return candidate.schemaVersion === TOOL_SETTINGS_SCHEMA_VERSION
    && typeof candidate.toolId === 'string'
    && typeof candidate.updatedAt === 'string'
    && Boolean(candidate.launch)
    && typeof candidate.launch === 'object'
    && (
      candidate.services === undefined
      || candidate.services === null
      || typeof candidate.services === 'object'
    );
}

export function isToolSettingsBridgeMessage(value: unknown): value is ToolSettingsBridgeMessage {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ToolSettingsBridgeMessage>;
  if (candidate.protocol !== TOOL_SETTINGS_BRIDGE_PROTOCOL) return false;
  if (candidate.type === 'settings.read') {
    return Boolean((candidate as { identity?: ToolSettingsIdentity }).identity?.toolId);
  }
  if (candidate.type === 'settings.write') {
    return isToolSettingsSnapshot((candidate as { snapshot?: unknown }).snapshot);
  }
  if (candidate.type === 'settings.changed' || candidate.type === 'settings.response') {
    const snapshot = (candidate as { snapshot?: unknown }).snapshot;
    return snapshot === null || isToolSettingsSnapshot(snapshot);
  }
  return false;
}

function normalizeServiceConfigRecord(
  value: unknown,
): Record<string, ToolServiceConfig> | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const services: Record<string, ToolServiceConfig> = {};
  for (const [serviceId, config] of Object.entries(value as Record<string, unknown>)) {
    if (!config || typeof config !== 'object') continue;
    const candidate = config as Partial<ToolServiceConfig>;
    services[serviceId] = {
      serviceId: typeof candidate.serviceId === 'string' ? candidate.serviceId : serviceId,
      enabled: candidate.enabled !== false,
      baseUrl: candidate.baseUrl == null ? candidate.baseUrl : String(candidate.baseUrl),
      rscEndpoint: candidate.rscEndpoint == null ? candidate.rscEndpoint : String(candidate.rscEndpoint),
      diagnostics: candidate.diagnostics == null ? candidate.diagnostics : Boolean(candidate.diagnostics),
      updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : undefined,
    };
  }
  return Object.keys(services).length > 0 ? services : undefined;
}
