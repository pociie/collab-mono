import type { PanelLayoutDef } from '@shared/workspace/panel-layout';

export type PresetNavigationMode = 'sidebar' | 'toolbar';

export const PRESET_SLOT_IDS = {
  navigation: 'preset-category-navigation',
  workspace: 'preset-category-workspace',
} as const;

export type PresetSlotId = (typeof PRESET_SLOT_IDS)[keyof typeof PRESET_SLOT_IDS];

export const PRESET_LAYOUTS: Record<PresetNavigationMode, PanelLayoutDef> = {
  sidebar: {
    direction: 'horizontal',
    panels: [
      {
        id: PRESET_SLOT_IDS.navigation,
        defaultSize: 22,
        minSize: 18,
        maxSize: 30,
        movable: false,
        resizable: true,
      },
      {
        id: PRESET_SLOT_IDS.workspace,
        defaultSize: 78,
        minSize: 60,
        movable: false,
        resizable: true,
      },
    ],
  },
  toolbar: {
    direction: 'vertical',
    panels: [
      {
        id: PRESET_SLOT_IDS.navigation,
        defaultSize: 11,
        minSize: 8,
        maxSize: 16,
        movable: false,
        resizable: false,
      },
      {
        id: PRESET_SLOT_IDS.workspace,
        defaultSize: 89,
        minSize: 70,
        movable: false,
        resizable: false,
      },
    ],
  },
};
