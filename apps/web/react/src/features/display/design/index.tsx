/**
 * DisplayPanel — 디스플레이 설정 도메인 패널
 *
 * DisplayPrefs 도메인을 알고 있는 유일한 UI 진입점.
 * SettingsPanel(shell) + 도메인 컨트롤(ModeControl, ThemeControl, SidebarControl)을 조합.
 * App.tsx는 이 컴포넌트만 import하면 됨.
 */

import { SettingsPanel } from '@/features/layout/frame/SettingsPanel';
import { SettingsSection } from '@/features/layout/frame/SettingsPanelPrimitives';
import { ModeControl }    from '@/features/display/design/mode';
import { ThemeControl }   from '@/features/display/design/color-theme';
import { SidebarControl } from '@/features/display/design/side-control';
import { FontControl } from '@/features/display/design/font';
import type { DisplayPrefs } from '@collab/app-display-system/read-model';

interface DesignSystemProps {
  open:         boolean;
  onClose:      () => void;
  prefs:        DisplayPrefs;
  onPrefChange: <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => void;
}

export const DesignSystemPanel = ({ open, onClose, prefs, onPrefChange }: DesignSystemProps) => (
  <SettingsPanel open={open} onClose={onClose} title="Design System">
    <SettingsSection label="Appearance" />
    <ModeControl
      value={prefs.theme}
      onChange={v => onPrefChange('theme', v)}
    />
    <ThemeControl
      value={prefs.colorTheme}
      darkMode={prefs.theme === 'dark'}
      onChange={v => onPrefChange('colorTheme', v)}
    />
    <FontControl
      family={prefs.fontFamily}
      scale={prefs.fontScale}
      onFamilyChange={v => onPrefChange('fontFamily', v)}
      onScaleChange={v => onPrefChange('fontScale', v)}
    />

    <SettingsSection label="Layout" />
    <SidebarControl
      collapsed={prefs.sidebarCollapsed}
      onChange={v => onPrefChange('sidebarCollapsed', v)}
    />
  </SettingsPanel>
);
