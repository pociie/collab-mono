import type { ColorThemeName, FontFamilyName, FontScaleName } from '../display-theme/index.js';
import {
  DEFAULT_COLOR_THEME,
  DEFAULT_FONT_FAMILY,
  DEFAULT_FONT_SCALE,
} from '../display-theme/index.js';

export type ThemeMode = 'dark' | 'light';

export interface DisplayPrefs {
  theme: ThemeMode;
  colorTheme: ColorThemeName;
  fontFamily: FontFamilyName;
  fontScale: FontScaleName;
  sidebarCollapsed: boolean;
}

export type DisplayPrefsSnapshot = DisplayPrefs;

export const DISPLAY_DEFAULTS: DisplayPrefs = {
  theme: 'dark',
  colorTheme: DEFAULT_COLOR_THEME,
  fontFamily: DEFAULT_FONT_FAMILY,
  fontScale: DEFAULT_FONT_SCALE,
  sidebarCollapsed: false,
} as const;
