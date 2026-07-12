'use client';

import { useEffect, useRef, useState } from 'react';
import type { DisplayPrefs } from '@collab/app-display-system/read-model';
import type { PresetNavigationMode } from './layout-config';
import { usePresetSlots } from './preset-slots';
import { PRESET_SETTINGS_SECTIONS } from './sections';
import { PresetToolRuntimeProvider } from './runtime/PresetToolRuntimeProvider';
import { usePresetStore } from './store/preset-store';
import { useTeamAgentSettings, usePersonalAgentSettings } from '@/application/queries/use-agent-settings';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import styles from './preset.module.css';

const SIDEBAR_MIN_WIDTH = 920;

export interface PresetSettingsBoardProps {
  prefs: DisplayPrefs;
  onPrefChange: <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => void;
  titleId?: string;
}

function usePresetNavigationMode(
  containerRef: React.RefObject<HTMLDivElement | null>,
): PresetNavigationMode {
  const [mode, setMode] = useState<PresetNavigationMode>('sidebar');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateMode = (width: number) => {
      setMode(width >= SIDEBAR_MIN_WIDTH ? 'sidebar' : 'toolbar');
    };

    updateMode(container.getBoundingClientRect().width);

    const observer = new ResizeObserver(entries => {
      const entry = entries[0];
      if (entry) updateMode(entry.contentRect.width);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  return mode;
}

export function PresetSettingsBoard({ prefs, onPrefChange, titleId }: PresetSettingsBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const navigationMode = usePresetNavigationMode(containerRef);
  const SettingsSection = PRESET_SETTINGS_SECTIONS[navigationMode];
  const slots = usePresetSlots({ prefs, onPrefChange, titleId });

  const activeTeamId  = useProjectWorkspaceStore(s => s.activeTeamId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const hydrateFromServer = usePresetStore(s => s.hydrateFromServer);

  const { data: teamSettings }     = useTeamAgentSettings(activeTeamId ?? undefined);
  const { data: personalSettings } = usePersonalAgentSettings(currentUserId ?? undefined);

  useEffect(() => {
    if (teamSettings && personalSettings) {
      hydrateFromServer(teamSettings, personalSettings);
    }
  }, [teamSettings, personalSettings, hydrateFromServer]);

  return (
    <div ref={containerRef} className={styles.board} data-preset-layout={navigationMode}>
      <PresetToolRuntimeProvider>
        <SettingsSection key={navigationMode} slots={slots} />
      </PresetToolRuntimeProvider>
    </div>
  );
}
