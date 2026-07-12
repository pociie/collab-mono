export type ColorThemeName =
  | 'midnight'
  | 'ivory'
  | 'sage'
  | 'rose'
  | 'aurora'
  | 'ember'
  | 'cobalt';

export type ColorThemeMode = 'both' | 'light' | 'dark';

export interface ColorTheme {
  name: ColorThemeName;
  label: string;
  mode: ColorThemeMode;
  primaryLight: string;
  surfaceLight: string;
  primaryDark: string;
  surfaceDark: string;
}

export type FontFamilyName =
  | 'pretendard'
  | 'suit'
  | 'noto-sans-kr'
  | 'system';

export type FontScaleName = 'compact' | 'default' | 'comfortable';

export interface FontFamilyOption {
  name: FontFamilyName;
  label: string;
  sample: string;
  description: string;
}

export const COLOR_THEMES: readonly ColorTheme[] = [
  {
    name: 'midnight',
    label: 'Midnight',
    mode: 'both',
    primaryLight: '#6671C7',
    surfaceLight: '#EEEEF8',
    primaryDark: '#9BA5F0',
    surfaceDark: '#0C0E16',
  },
  {
    name: 'ivory',
    label: 'Ivory',
    mode: 'light',
    primaryLight: '#8B7355',
    surfaceLight: '#FAF8F3',
    primaryDark: '#E4A63A',
    surfaceDark: '#34220F',
  },
  {
    name: 'sage',
    label: 'Sage',
    mode: 'light',
    primaryLight: '#4D7A5F',
    surfaceLight: '#F4F6F2',
    primaryDark: '#58C184',
    surfaceDark: '#183321',
  },
  {
    name: 'rose',
    label: 'Rose',
    mode: 'light',
    primaryLight: '#9B6878',
    surfaceLight: '#F7F4F5',
    primaryDark: '#D37798',
    surfaceDark: '#3A1825',
  },
  {
    name: 'aurora',
    label: 'Aurora',
    mode: 'dark',
    primaryLight: '#3DD4C5',
    surfaceLight: '#EBF8F7',
    primaryDark: '#3DD4C5',
    surfaceDark: '#071B1A',
  },
  {
    name: 'ember',
    label: 'Ember',
    mode: 'dark',
    primaryLight: '#FF8040',
    surfaceLight: '#FFF0E8',
    primaryDark: '#FF8040',
    surfaceDark: '#1A0D06',
  },
  {
    name: 'cobalt',
    label: 'Cobalt',
    mode: 'dark',
    primaryLight: '#4A9AFF',
    surfaceLight: '#EAF1FF',
    primaryDark: '#4A9AFF',
    surfaceDark: '#080E1C',
  },
] as const;

export const DEFAULT_COLOR_THEME: ColorThemeName = 'midnight';

export const LIGHT_COLOR_THEMES: readonly ColorTheme[] =
  COLOR_THEMES.filter(theme => theme.mode === 'both' || theme.mode === 'light');

export const DARK_COLOR_THEMES: readonly ColorTheme[] =
  COLOR_THEMES.filter(theme => theme.mode === 'both' || theme.mode === 'dark');

export const FONT_FAMILIES: readonly FontFamilyOption[] = [
  {
    name: 'pretendard',
    label: 'Pretendard',
    sample: '협업의 흐름을 한눈에',
    description: '한글과 영문이 균형 잡힌 기본 UI 글꼴',
  },
  {
    name: 'suit',
    label: 'SUIT',
    sample: '명확한 정보와 빠른 판단',
    description: '작은 크기에서도 선명한 업무용 산세리프',
  },
  {
    name: 'noto-sans-kr',
    label: 'Noto Sans KR',
    sample: '문서와 미션을 자연스럽게',
    description: '긴 문서 본문에 안정적인 범용 한글 글꼴',
  },
  {
    name: 'system',
    label: 'System UI',
    sample: '운영체제에 가장 익숙한 화면',
    description: '별도 웹폰트 없이 기기 기본 UI 글꼴 사용',
  },
] as const;

export const FONT_SCALES: readonly {
  name: FontScaleName;
  label: string;
}[] = [
  { name: 'compact', label: '작게' },
  { name: 'default', label: '기본' },
  { name: 'comfortable', label: '크게' },
] as const;

export const DEFAULT_FONT_FAMILY: FontFamilyName = 'pretendard';
export const DEFAULT_FONT_SCALE: FontScaleName = 'default';
