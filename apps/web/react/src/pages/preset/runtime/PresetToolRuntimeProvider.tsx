'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isToolSettingsBridgeMessage } from '@collab/app-tool-runtime';
import type { ToolSettingsSnapshot } from '@collab/app-tool-runtime';
import type { DisplaySystemPort } from '@collab/app-display-system/inbound';
import { useDisplaySystem } from '@collab/app-display-system/react';
import { presetTooling } from '../panels/tools/presetTooling';

type PresetToolRuntimeContextValue = {
  version: number;
  displayRuntime: DisplaySystemPort;
  refreshTooling: () => void;
  installTool: (input: { toolId: string; surfaceId?: string }) => void;
  openTool: (input: { toolId: string; surfaceId?: string }) => void;
  disableTool: (input: { toolId: string; surfaceId?: string }) => void;
  removeTool: (input: { toolId: string; surfaceId?: string }) => void;
  saveToolSettings: (snapshot: ToolSettingsSnapshot) => void;
};

const PresetToolRuntimeContext = createContext<PresetToolRuntimeContextValue | null>(null);

export function PresetToolRuntimeProvider({ children }: { children: ReactNode }) {
  const { runtime } = useDisplaySystem();
  const [version, setVersion] = useState(0);

  const refreshTooling = useCallback(() => {
    setVersion(current => current + 1);
  }, []);

  useEffect(() => {
    const stopToolBridge = presetTooling.startToolRuntimeBridge({ displayRuntime: runtime });
    const stopPreferenceSync = runtime.subscribe(() => {
      presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
    });

    const onMessage = (event: MessageEvent<unknown>) => {
      if (!isToolSettingsBridgeMessage(event.data)) return;
      if (event.data.type !== 'settings.changed' && event.data.type !== 'settings.response') return;
      const snapshot = event.data.snapshot;
      if (!snapshot) return;
      presetTooling.saveToolSettings(snapshot);
      refreshTooling();
      presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
    };

    window.addEventListener('message', onMessage);
    presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });

    return () => {
      stopToolBridge();
      stopPreferenceSync();
      window.removeEventListener('message', onMessage);
    };
  }, [refreshTooling, runtime]);

  const value = useMemo<PresetToolRuntimeContextValue>(
    () => ({
      version,
      displayRuntime: runtime,
      refreshTooling,
      installTool(input) {
        presetTooling.installTool(input);
        refreshTooling();
        presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
      },
      openTool(input) {
        presetTooling.openTool({
          ...input,
          displayRuntime: runtime,
        });
        refreshTooling();
      },
      disableTool(input) {
        presetTooling.disableTool(input);
        refreshTooling();
      },
      removeTool(input) {
        presetTooling.removeTool(input);
        refreshTooling();
      },
      saveToolSettings(snapshot) {
        presetTooling.saveToolSettings(snapshot);
        refreshTooling();
        presetTooling.synchronizeDisplayPreferences({ displayRuntime: runtime });
      },
    }),
    [refreshTooling, runtime, version],
  );

  return (
    <PresetToolRuntimeContext.Provider value={value}>{children}</PresetToolRuntimeContext.Provider>
  );
}

export function usePresetToolRuntime() {
  const value = useContext(PresetToolRuntimeContext);
  if (!value) {
    throw new Error('usePresetToolRuntime must be used inside PresetToolRuntimeProvider.');
  }
  return value;
}
