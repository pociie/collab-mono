import type {
  PresetToolEntry,
  PresetToolCardEntry,
  ToolSurfaceHealthReadModel,
  ToolCatalogEntry,
  ToolLaunchReadModel,
} from '../../../read-model.js';
import type { DisplaySystemPort } from '@collab/app-display-system/inbound';
import type { ToolBinding } from '../../../domain/tool-binding/index.js';
import type { ToolRuntimeSession } from '../../../domain/tool-session/index.js';
import type { ToolSettingsIdentity, ToolSettingsSnapshot } from '../../../domain/tool-settings/index.js';

export type ToolRuntimePort = {
  listToolCatalog(): ToolCatalogEntry[];
  listPresetToolEntries(): PresetToolEntry[];
  listPresetToolCards(): PresetToolCardEntry[];
  listToolBindings(): ToolBinding[];
  listRunningToolSessions(): ToolRuntimeSession[];
  saveToolBinding(binding: ToolBinding): void;
  deleteToolBinding(input: { toolId: string; surfaceId?: string }): void;
  installTool(input: { toolId: string; surfaceId?: string }): ToolSettingsSnapshot;
  disableTool(input: { toolId: string; surfaceId?: string }): void;
  removeTool(input: { toolId: string; surfaceId?: string }): void;
  readToolSettings(identity: ToolSettingsIdentity): ToolSettingsSnapshot | null;
  saveToolSettings(snapshot: ToolSettingsSnapshot): void;
  clearToolSettings(identity: ToolSettingsIdentity): void;
  resolveToolLaunch(input: { toolId: string; surfaceId?: string; settings?: ToolSettingsSnapshot | null }): ToolLaunchReadModel;
  openTool(input: {
    toolId: string;
    surfaceId?: string;
    displayRuntime: DisplaySystemPort;
  }): ToolRuntimeSession | null;
  registerToolTarget(input: {
    sessionId?: string;
    toolId: string;
    surfaceId?: string;
    target: Pick<Window, 'postMessage'> & { readonly closed?: boolean };
    origin: string;
    displayRuntime: DisplaySystemPort;
    source: ToolRuntimeSession['source'];
  }): ToolRuntimeSession;
  synchronizeDisplayPreferences(input: { displayRuntime: DisplaySystemPort }): void;
  startToolRuntimeBridge(input: { displayRuntime: DisplaySystemPort; window?: Window | null }): () => void;
  checkToolSurface(input: { toolId: string; surfaceId: string }): Promise<ToolSurfaceHealthReadModel>;
};

export type DesignToolingPort = ToolRuntimePort;
