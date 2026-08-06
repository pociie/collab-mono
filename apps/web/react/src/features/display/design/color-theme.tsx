import { LIGHT_COLOR_THEMES, DARK_COLOR_THEMES } from '@collab/app-display-system/read-model';
import type { ColorThemeName } from '@collab/app-display-system/read-model';
import { SettingsRow, CheckMark } from '@/features/layout/frame/SettingsPanelPrimitives';
import { isLight } from '@/features/layout/frame/settings-color-utils';

interface ThemeControlProps {
  value: ColorThemeName;
  darkMode: boolean;
  onChange: (v: ColorThemeName) => void;
}

export const ThemeControl = ({ value, darkMode, onChange }: ThemeControlProps) => {
  const themes = darkMode ? DARK_COLOR_THEMES : LIGHT_COLOR_THEMES;
  return (
    <SettingsRow label="Color Theme">
      <div className="sp-chips" role="radiogroup">
        {themes.map(theme => {
          const surface = darkMode ? theme.surfaceDark : theme.surfaceLight;
          const primary = darkMode ? theme.primaryDark : theme.primaryLight;
          const on = theme.name === value;
          return (
            <button
              key={theme.name}
              type="button"
              className="sp-chip"
              role="radio"
              aria-checked={on}
              data-on={on ? '1' : '0'}
              title={theme.label}
              style={{ background: surface }}
              onClick={() => onChange(theme.name)}
            >
              <span style={{ background: primary }} />
              <span className="sp-chip-label">{theme.label}</span>
              {on && <CheckMark light={isLight(surface)} />}
            </button>
          );
        })}
      </div>
    </SettingsRow>
  );
};
