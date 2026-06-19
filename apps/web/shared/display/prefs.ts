import type { ColorThemeName } from './themes';
import { DEFAULT_COLOR_THEME } from './themes';
import type { FontFamilyName, FontScaleName } from './fonts';
import { DEFAULT_FONT_FAMILY, DEFAULT_FONT_SCALE } from './fonts';

export type ThemeMode = 'dark' | 'light';

export interface DisplayPrefs {
  theme:            ThemeMode;
  colorTheme:       ColorThemeName;
  fontFamily:       FontFamilyName;
  fontScale:        FontScaleName;
  sidebarCollapsed: boolean;
}

export const DISPLAY_DEFAULTS: DisplayPrefs = {
  theme:            'dark',
  colorTheme:       DEFAULT_COLOR_THEME,
  fontFamily:       DEFAULT_FONT_FAMILY,
  fontScale:        DEFAULT_FONT_SCALE,
  sidebarCollapsed: false,
} as const;
