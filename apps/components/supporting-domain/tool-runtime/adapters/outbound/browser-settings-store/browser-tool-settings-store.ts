import type { ToolSettingsSnapshot } from '../../../domain/tool-settings/index.js';
import { toolSettingsStorageId } from '../../../domain/tool-settings/index.js';
import type { ToolSettingsStorePort } from '../../../application/ports/outbound/tool-settings-store-port.js';

export type BrowserToolSettingsStoreOptions = {
  storageKey?: string;
  initialSettings?: ToolSettingsSnapshot[];
};

const DEFAULT_STORAGE_KEY = 'collab:preset:tool-settings';

export function createBrowserToolSettingsStore(
  options: BrowserToolSettingsStoreOptions = {},
): ToolSettingsStorePort {
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const initialSettings = Object.fromEntries(
    (options.initialSettings ?? []).map(snapshot => [toolSettingsStorageId(snapshot), snapshot]),
  );

  return {
    readSettings(identity) {
      const stored = readStoredSettings(storageKey);
      return (stored ?? initialSettings)[toolSettingsStorageId(identity)] ?? null;
    },
    saveSettings(snapshot) {
      const current = readStoredSettings(storageKey) ?? initialSettings;
      current[toolSettingsStorageId(snapshot)] = snapshot;
      writeStoredSettings(storageKey, current);
    },
    clearSettings(identity) {
      const current = readStoredSettings(storageKey) ?? initialSettings;
      delete current[toolSettingsStorageId(identity)];
      writeStoredSettings(storageKey, current);
    },
  };
}

function readStoredSettings(storageKey: string): Record<string, ToolSettingsSnapshot> | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(storageKey);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { settings?: Record<string, ToolSettingsSnapshot> };
    return parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
  } catch {
    return {};
  }
}

function writeStoredSettings(storageKey: string, settings: Record<string, ToolSettingsSnapshot>) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(storageKey, JSON.stringify({ settings }));
}
