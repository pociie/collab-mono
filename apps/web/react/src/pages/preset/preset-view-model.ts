import type { IconName } from '@/features/display/ui/Icon';

export type CategoryId =
  | 'general'
  | 'design'
  | 'engineering'
  | 'team'
  | 'storage'
  | 'plugins'
  | 'tools';

export interface Category {
  id: CategoryId;
  label: string;
  icon: IconName;
  title: string;
  desc: string;
}

export const CATEGORIES: Category[] = [
  {
    id: 'general',
    label: '일반',
    icon: 'settings',
    title: '일반',
    desc: '언어, 알림, 데이터 설정을 관리합니다.',
  },
  {
    id: 'design',
    label: '디자인',
    icon: 'sun',
    title: '디자인',
    desc: '테마 모드, 색상, 레이아웃을 설정합니다.',
  },
  {
    id: 'engineering',
    label: '엔지니어링',
    icon: 'code',
    title: '엔지니어링 설정',
    desc: '팀 규칙, 실행 하네스, 개인 환경을 구성합니다.',
  },
  {
    id: 'storage',
    label: '저장소',
    icon: 'folder',
    title: '저장소',
    desc: '팀 데이터를 읽어올 저장소 어댑터를 선택합니다.',
  },
  {
    id: 'team',
    label: '팀 관리',
    icon: 'users',
    title: '팀 관리',
    desc: '팀 초대를 발급하고 참여 상태를 안전하게 관리합니다.',
  },
  {
    id: 'plugins',
    label: '플러그인',
    icon: 'sparkles',
    title: '플러그인',
    desc: 'RSC 뷰어와 편집 확장을 검색하고 팀 단위로 활성화합니다.',
  },
  {
    id: 'tools',
    label: '도구',
    icon: 'grid',
    title: '도구',
    desc: '작업에 필요한 로컬 도구를 열고 현재 애플리케이션과 연결합니다.',
  },
];
