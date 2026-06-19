import { withPanelLayout } from '@/features/layout';
import type { Slots } from '@/features/layout';
import type { PresetNavigationMode } from '@/pages/preset/layout-config';
import { PRESET_LAYOUTS } from '@/pages/preset/layout-config';

function PresetSettingsSectionBase(_: { slots: Slots }) {
  return null;
}

export const PresetSidebarSettingsSection = withPanelLayout(
  'preset-sidebar-settings',
  PRESET_LAYOUTS.sidebar,
  { storageKey: 'preset:settings:sidebar' },
)(PresetSettingsSectionBase);

export const PresetToolbarSettingsSection = withPanelLayout(
  'preset-toolbar-settings',
  PRESET_LAYOUTS.toolbar,
  { storageKey: 'preset:settings:toolbar' },
)(PresetSettingsSectionBase);

export const PRESET_SETTINGS_SECTIONS: Record<
  PresetNavigationMode,
  typeof PresetSidebarSettingsSection
> = {
  sidebar: PresetSidebarSettingsSection,
  toolbar: PresetToolbarSettingsSection,
};
