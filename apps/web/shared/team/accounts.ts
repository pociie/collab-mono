/**
 * Collab.AI — 팀 계정 목록
 *
 * 출처: workspace/Collab/shell.jsx TEAM_ACCOUNTS, PROJECTS
 */

export interface TeamMember {
  readonly initials: string;
  readonly name: string;
  readonly color: string;
  readonly status?: 'active' | 'busy';
}

export interface Team {
  readonly id: string;
  readonly name: string;
  /** 사이드바 TeamSwitcher 에 표시되는 2자 약어 */
  readonly short: string;
  readonly lang: string;
  readonly accent: string;
  readonly role: string;
  readonly members: readonly TeamMember[];
}

export const TEAM_ACCOUNTS: readonly Team[] = [
  {
    id:      'product',
    name:    'Product Team',
    short:   'PT',
    lang:    '한국어',
    accent:  '#8E97E8',
    role:    'Product Designer',
    members: [
      { initials: 'JL', name: '이지수', color: '#8E97E8', status: 'active' },
      { initials: 'MK', name: '김민지', color: '#D070BC', status: 'busy'   },
      { initials: 'YC', name: '최윤재', color: '#E3A53A' },
    ],
  },
  {
    id:      'platform',
    name:    'Platform API',
    short:   'PA',
    lang:    'English',
    accent:  '#2C7CD1',
    role:    'API Reviewer',
    members: [
      { initials: 'PS', name: '박성호', color: '#3BB371', status: 'active' },
      { initials: 'KD', name: '김도현', color: '#2C7CD1', status: 'active' },
      { initials: 'AM', name: 'Alex M.', color: '#6FB5B2' },
    ],
  },
  {
    id:      'global',
    name:    'Global Launch',
    short:   'GL',
    lang:    '日本語',
    accent:  '#B5489E',
    role:    'Launch Liaison',
    members: [
      { initials: 'HY', name: '한유리', color: '#A78CD6', status: 'active' },
      { initials: 'RS', name: 'Rina S.', color: '#B5489E' },
      { initials: 'TK', name: 'Takumi',  color: '#C77700', status: 'busy'  },
    ],
  },
] as const;

export interface Project {
  readonly id: string;
  readonly name: string;
  readonly accent: string;
  readonly current?: boolean;
}

export const PROJECTS: readonly Project[] = [
  { id: 'p1', name: 'Pebble v2',      accent: '#8E97E8', current: true },
  { id: 'p2', name: 'Internal Tools', accent: '#6E7682' },
  { id: 'p3', name: 'Mobile App',     accent: '#D070BC' },
] as const;

export const DEFAULT_TEAM_ID = 'product' as const;
