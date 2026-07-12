import {
  DARK_COLOR_THEMES,
  DEFAULT_COLOR_THEME,
  DEFAULT_FONT_FAMILY,
  DEFAULT_FONT_SCALE,
  FONT_FAMILIES,
  FONT_SCALES,
  LIGHT_COLOR_THEMES,
} from '../display-theme/index.js';
import { DISPLAY_DEFAULTS, type DisplayPrefs } from './display-preferences.js';

const validThemes = new Set(['dark', 'light']);
const validLightColorThemes = new Set(LIGHT_COLOR_THEMES.map(theme => theme.name));
const validDarkColorThemes = new Set(DARK_COLOR_THEMES.map(theme => theme.name));
const validFontFamilies = new Set(FONT_FAMILIES.map(font => font.name));
const validFontScales = new Set(FONT_SCALES.map(scale => scale.name));

export function sanitizeDisplayPrefs(value: Partial<DisplayPrefs> | null | undefined): DisplayPrefs {
  const theme = value?.theme && validThemes.has(value.theme)
    ? value.theme
    : DISPLAY_DEFAULTS.theme;
  const validColorThemes = theme === 'dark' ? validDarkColorThemes : validLightColorThemes;
  const colorTheme = value?.colorTheme && validColorThemes.has(value.colorTheme)
    ? value.colorTheme
    : DEFAULT_COLOR_THEME;
  const fontFamily = value?.fontFamily && validFontFamilies.has(value.fontFamily)
    ? value.fontFamily
    : DEFAULT_FONT_FAMILY;
  const fontScale = value?.fontScale && validFontScales.has(value.fontScale)
    ? value.fontScale
    : DEFAULT_FONT_SCALE;

  return {
    ...DISPLAY_DEFAULTS,
    ...value,
    theme,
    colorTheme,
    fontFamily,
    fontScale,
  };
}
