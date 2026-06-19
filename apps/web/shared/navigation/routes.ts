/**
 * Collab.AI — 앱 전체 라우트 맵
 *
 * 모든 프레임워크 구현체가 이 파일을 소비합니다.
 * 라우트 추가/수정은 여기서만 합니다.
 *
 * 출처: workspace/Collab/app.jsx (view switch) + shell.jsx (NAV)
 */

export interface RouteDefinition {
  readonly id: string;
  /** 사이드바 및 Topbar 에 표시되는 이름 */
  readonly label: string;
  /** ds-primitives Icon 이름 */
  readonly icon: string;
  /** 사이드바 그룹 */
  readonly group: 'TEAM' | 'WORKSPACE' | 'SETTING';
  /**
   * true: 콘텐츠 영역이 패딩 없이 전체를 채움 (workspace, subagent, output)
   * false: .workspace-body 패딩 적용
   */
  readonly isFullBleed: boolean;
  /** 사이드바 배지 숫자. null이면 표시 안 함 */
  readonly badge?: string | null;
}

export const ROUTES = {
  collaborate: {
    id:          'collaborate',
    label:       'Collaborate',
    icon:        'users',
    group:       'TEAM',
    isFullBleed: false,
    badge:       '3',
  },
  dashboard: {
    id:          'dashboard',
    label:       '대시 보드',
    icon:        'home',
    group:       'WORKSPACE',
    isFullBleed: false,
    badge:       null,
  },
  workspace: {
    id:          'workspace',
    label:       '내 작업',
    icon:        'sparkles',
    group:       'WORKSPACE',
    isFullBleed: true,
    badge:       '2',
  },
  subagent: {
    id:          'subagent',
    label:       '에이전트 모니터',
    icon:        'activity',
    group:       'WORKSPACE',
    isFullBleed: true,
    badge:       null,
  },
  history: {
    id:          'history',
    label:       '작업 이력',
    icon:        'clock',
    group:       'WORKSPACE',
    isFullBleed: false,
    badge:       null,
  },
  share: {
    id:          'share',
    label:       '작업 공유 & 피드백',
    icon:        'users',
    group:       'WORKSPACE',
    isFullBleed: false,
    badge:       '3',
  },
  output: {
    id:          'output',
    label:       '보고서',
    icon:        'folder',
    group:       'WORKSPACE',
    isFullBleed: true,
    badge:       '12',
  },
  preset: {
    id:          'preset',
    label:       '엔지니어링 설정',
    icon:        'settings',
    group:       'SETTING',
    isFullBleed: false,
    badge:       null,
  },
} as const satisfies Record<string, RouteDefinition>;

export type RouteId = keyof typeof ROUTES;

/** 사이드바 그룹 순서대로 정렬된 route 목록 */
export const ROUTE_LIST = Object.values(ROUTES) as RouteDefinition[];

/** 기본 진입 라우트 */
export const DEFAULT_ROUTE: RouteId = 'dashboard';
