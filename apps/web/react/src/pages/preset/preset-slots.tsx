'use client';

import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { DisplayPrefs } from '@collab/app-display-system/read-model';
import type { PresetSlotId } from './layout-config';
import { PRESET_SLOT_IDS } from './layout-config';
import { PresetCategoryNavigation, PresetCategoryWorkspace } from './preset-slot-content';

export interface PresetSlotProps {
  prefs: DisplayPrefs;
  onPrefChange: <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => void;
  titleId?: string;
}

export type PresetSlots = Record<PresetSlotId, ReactNode>;

export function usePresetSlots({ prefs, onPrefChange, titleId }: PresetSlotProps): PresetSlots {
  return useMemo(
    () => ({
      [PRESET_SLOT_IDS.navigation]: <PresetCategoryNavigation />,
      [PRESET_SLOT_IDS.workspace]: (
        <PresetCategoryWorkspace prefs={prefs} onPrefChange={onPrefChange} titleId={titleId} />
      ),
    }),
    [onPrefChange, prefs, titleId],
  );
}
