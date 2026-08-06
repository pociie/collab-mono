import { useCallback } from 'react';
import { useDisplaySystem } from '@collab/app-display-system/react';
import type { DisplayPrefs } from '@collab/app-display-system/read-model';

export function useDisplayPrefs() {
  const { preferences, setPreferences } = useDisplaySystem();

  const setPref = useCallback(
    <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => {
      setPreferences({ [key]: value } as Partial<DisplayPrefs>);
    },
    [setPreferences],
  );

  return { prefs: preferences, setPref };
}
