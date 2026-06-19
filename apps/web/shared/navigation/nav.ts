/**
 * Collab.AI — 사이드바 네비게이션 설정
 *
 * 출처: workspace/Collab/shell.jsx NAV
 * RouteId 를 참조해 라우트 정의와 연동합니다.
 */

import type { RouteId } from './routes';

export interface NavItem {
  readonly id: RouteId;
  readonly label: string;
  readonly icon: string;
  readonly badge?: string | null;
}

export interface NavGroup {
  readonly group: string;
  readonly items: readonly NavItem[];
}

export const NAV: readonly NavGroup[] = [
  {
    group: 'TEAM',
    items: [
      { id: 'collaborate', label: 'Collaborate',       icon: 'users',    badge: '3' },
    ],
  },
  {
    group: 'WORKSPACE',
    items: [
      { id: 'dashboard',  label: '대시 보드',           icon: 'home',     badge: null },
      { id: 'workspace',  label: '내 작업',             icon: 'sparkles', badge: '2'  },
      { id: 'history',    label: '작업 이력',           icon: 'clock',    badge: null },
      { id: 'share',      label: '작업 공유 & 피드백',  icon: 'users',    badge: '3'  },
      { id: 'output',     label: '보고서',              icon: 'folder',   badge: '12' },
      { id: 'subagent',   label: '에이전트 모니터',     icon: 'activity', badge: null },
    ],
  },
] as const;

/** Topbar 에서 view 별 제목/부제를 가져오기 위한 맵 */
export const TOPBAR_TITLES: Record<RouteId, readonly [string, string]> = {
  dashboard:   ['팀 홈',          '팀 프로젝트 현황'],
  workspace:   ['내 작업',        '미션 진행 중'],
  subagent:    ['에이전트 모니터', 'Sub-agent 작업 조정'],
  history:     ['작업 이력',      'DOCS inline trace'],
  share:       ['팀 공유',        '팀 간 산출물 검토'],
  output:      ['Outputs',        '산출물 갤러리'],
  preset:      ['팀 규칙',        '언어 · 공유 · AI 협업 규칙 설정'],
  collaborate: ['Collaborate',    '회의실 준비 · 팀별 참여 큐'],
} as const;
