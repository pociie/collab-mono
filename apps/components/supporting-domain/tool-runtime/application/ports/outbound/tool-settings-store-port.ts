import type { ToolSettingsIdentity, ToolSettingsSnapshot } from '../../../domain/tool-settings/index.js';

export type ToolSettingsStorePort = {
  readSettings(identity: ToolSettingsIdentity): ToolSettingsSnapshot | null;
  saveSettings(snapshot: ToolSettingsSnapshot): void;
  clearSettings(identity: ToolSettingsIdentity): void;
};
