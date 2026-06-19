export type ColorThemeName =
  | 'midnight'
  | 'ivory' | 'sage' | 'rose'        // light-only
  | 'aurora' | 'ember' | 'cobalt';   // dark-only

export type ColorThemeMode = 'both' | 'light' | 'dark';

export interface ColorTheme {
  name:         ColorThemeName;
  label:        string;
  /** 'light' = light mode only, 'dark' = dark mode only, 'both' = always available */
  mode:         ColorThemeMode;
  /** ThemeControl 칩 미리보기용 — light 모드 프리뷰 색상 */
  primaryLight: string;
  surfaceLight: string;
  /** ThemeControl 칩 미리보기용 — dark 모드 vivid 색상 */
  primaryDark:  string;
  surfaceDark:  string;
}

export const COLOR_THEMES: readonly ColorTheme[] = [
  {
    name:         'midnight',
    label:        'Midnight',
    mode:         'both',
    primaryLight: '#6671C7',
    surfaceLight: '#EEEEF8',
    primaryDark:  '#9BA5F0',
    surfaceDark:  '#0C0E16',
  },
  {
    name:         'ivory',
    label:        'Ivory',
    mode:         'light',
    primaryLight: '#8B7355',
    surfaceLight: '#FAF8F3',
    primaryDark:  '#E4A63A',   // unused in dark mode
    surfaceDark:  '#34220F',
  },
  {
    name:         'sage',
    label:        'Sage',
    mode:         'light',
    primaryLight: '#4D7A5F',
    surfaceLight: '#F4F6F2',
    primaryDark:  '#58C184',   // unused in dark mode
    surfaceDark:  '#183321',
  },
  {
    name:         'rose',
    label:        'Rose',
    mode:         'light',
    primaryLight: '#9B6878',
    surfaceLight: '#F7F4F5',
    primaryDark:  '#D37798',   // unused in dark mode
    surfaceDark:  '#3A1825',
  },
  {
    name:         'aurora',
    label:        'Aurora',
    mode:         'dark',
    primaryLight: '#3DD4C5',   // unused in light mode
    surfaceLight: '#EBF8F7',
    primaryDark:  '#3DD4C5',
    surfaceDark:  '#071B1A',
  },
  {
    name:         'ember',
    label:        'Ember',
    mode:         'dark',
    primaryLight: '#FF8040',   // unused in light mode
    surfaceLight: '#FFF0E8',
    primaryDark:  '#FF8040',
    surfaceDark:  '#1A0D06',
  },
  {
    name:         'cobalt',
    label:        'Cobalt',
    mode:         'dark',
    primaryLight: '#4A9AFF',   // unused in light mode
    surfaceLight: '#EAF1FF',
    primaryDark:  '#4A9AFF',
    surfaceDark:  '#080E1C',
  },
] as const;

export const DEFAULT_COLOR_THEME: ColorThemeName = 'midnight';

export const LIGHT_COLOR_THEMES: readonly ColorTheme[] =
  COLOR_THEMES.filter(t => t.mode === 'both' || t.mode === 'light');

export const DARK_COLOR_THEMES: readonly ColorTheme[] =
  COLOR_THEMES.filter(t => t.mode === 'both' || t.mode === 'dark');
