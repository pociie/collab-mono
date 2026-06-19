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
