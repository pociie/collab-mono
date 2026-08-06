// ── Agent ─────────────────────────────────────────────────────────────────────

export type AgentKind = 'spec' | 'code' | 'design' | 'qa' | 'doc' | 'report';

export const AGENT_META: Record<AgentKind, { label: string; color: string; initial: string }> = {
  spec: { label: 'Spec', color: 'var(--agent-spec)', initial: 'S' },
  code: { label: 'Code', color: 'var(--agent-code)', initial: 'C' },
  design: { label: 'Design', color: 'var(--agent-design)', initial: 'D' },
  qa: { label: 'QA', color: 'var(--agent-qa)', initial: 'Q' },
  doc: { label: 'Doc', color: 'var(--agent-doc)', initial: 'T' },
  report: { label: 'Report', color: 'var(--agent-report)', initial: 'R' },
};

// ── Document blocks ────────────────────────────────────────────────────────────

interface DocBlockBase {
  id: string;
}

export interface DocHeadingBlock extends DocBlockBase {
  type: 'h1' | 'h2';
  text: string;
}
export interface DocParagraphBlock extends DocBlockBase {
  type: 'p' | 'bullet';
  text: string;
}
export interface DocCalloutBlock extends DocBlockBase {
  type: 'callout';
  icon: string;
  tone: 'primary' | 'default';
  text: string;
}
export interface DocMetaBlock extends DocBlockBase {
  type: 'meta';
  authorInitials: string;
  authorColor: string;
  authorName: string;
  lastEdited: string;
  collaborators: { id: string; initials: string; color: string }[];
}
export interface DocTodoBlock extends DocBlockBase {
  type: 'todo';
  text: string;
  checked?: boolean;
  candidate?: boolean;
  candidateReason?: string;
  suggestedAgents?: AgentKind[];
  eta?: string;
  assigneeInitials?: string;
  assigneeColor?: string;
  assigneeName?: string;
}
export interface DocCodeBlock extends DocBlockBase {
  type: 'code';
  lang: string;
  text: string;
}

export type DocBlock =
  | DocHeadingBlock
  | DocParagraphBlock
  | DocCalloutBlock
  | DocMetaBlock
  | DocTodoBlock
  | DocCodeBlock;

// ── Dashboard types ────────────────────────────────────────────────────────────

export type DashboardHeaderCopy = {
  title: string;
  descriptionPrefix: string;
  descriptionAccent: string;
  descriptionSuffix: string;
};

export type DashboardBoardMission = {
  id: string;
  title: string;
  source: 'doc' | 'manual';
  fromDoc?: string;
  eta: string;
  suggestedAgents: AgentKind[];
  assigneeInitials?: string;
  assigneeColor?: string;
  assigneeName?: string;
};

export type DashboardCategory = {
  id: string;
  label: string;
  count: number;
  color: string;
  missions: DashboardBoardMission[];
};

export type DashboardDocument = {
  id: string;
  title: string;
  emoji?: string;
  active?: boolean;
  candidateCount: number;
  blocks?: DocBlock[];
};

export type DashboardMissionLaneId = 'pool' | 'mine' | 'others';

export type DashboardMissionLane = {
  id: DashboardMissionLaneId;
  label: string;
  subtitle: string;
  count: number;
  color: string;
};

export type DashboardWorkload = {
  memberId: string;
  name: string;
  role: string;
  initials: string;
  color: string;
  loadDays: number;
  missionCount: number;
};

export const WORKLOAD_CAPACITY = 5;

export type DashboardDeadlineMission = {
  id: string;
  title: string;
  due: string;
  suggestedAgents: AgentKind[];
  assigneeInitials?: string;
  assigneeColor?: string;
  fromDoc?: string;
};

export type DashboardViewModel = {
  header: DashboardHeaderCopy;
  categories: DashboardCategory[];
  documents: DashboardDocument[];
  activeDocumentTitle: string;
  activeDocumentMeta: string;
  missionCandidateCount: number;
  missionLanes: DashboardMissionLane[];
  workload: DashboardWorkload[];
  deadlineMissions: DashboardDeadlineMission[];
};

// ── Placeholder data ───────────────────────────────────────────────────────────

export const DASHBOARD_PLACEHOLDER: DashboardViewModel = {
  header: {
    title: '대시보드',
    descriptionPrefix: '팀 계획 문서를 읽고',
    descriptionAccent: 'Mission으로 추출',
    descriptionSuffix: '한 뒤, 카드를 끌어다 내 작업에 할당하세요.',
  },

  categories: [
    {
      id: 'code',
      label: '개발',
      count: 2,
      color: 'var(--agent-code)',
      missions: [
        {
          id: 'mc-1',
          title: '토스 SDK — 하이브리드 통합 스파이크',
          source: 'doc',
          fromDoc: 'Sprint Notes',
          eta: '1d',
          suggestedAgents: ['code'],
        },
        {
          id: 'mc-2',
          title: '국제 카드 분기 알고리즘 정의',
          source: 'doc',
          fromDoc: '결제 모듈 PRD',
          eta: '0.5d',
          suggestedAgents: ['code', 'spec'],
          assigneeInitials: 'PS',
          assigneeColor: '#5BA4FF',
          assigneeName: '박성민',
        },
      ],
    },
    {
      id: 'design',
      label: '디자인',
      count: 1,
      color: 'var(--agent-design)',
      missions: [
        {
          id: 'mc-3',
          title: '온보딩 3-step 와이어 → 인터랙션 명세',
          source: 'doc',
          fromDoc: 'Design Brief',
          eta: '1.5d',
          suggestedAgents: ['design'],
        },
      ],
    },
    {
      id: 'doc',
      label: '문서',
      count: 2,
      color: 'var(--agent-doc)',
      missions: [
        {
          id: 'mc-4',
          title: '결제 모듈 PRD 섹션 3 (에러 케이스) 보강',
          source: 'doc',
          fromDoc: 'Sprint Notes',
          eta: '0.5d',
          suggestedAgents: ['spec', 'doc'],
        },
        {
          id: 'mc-5',
          title: 'API 변경점 가이드 v2.1 — 프론트 팀 공유',
          source: 'doc',
          fromDoc: 'Sprint Notes',
          eta: '0.5d',
          suggestedAgents: ['doc'],
        },
      ],
    },
  ],

  documents: [
    {
      id: 'sprint',
      title: 'Sprint Notes',
      emoji: '📋',
      active: true,
      candidateCount: 5,
      blocks: [
        { id: 'b1', type: 'h1', text: '5월 4주차 스프린트 노트' },
        {
          id: 'b2',
          type: 'meta',
          authorInitials: 'JL',
          authorColor: '#8E97E8',
          authorName: '이지수',
          lastEdited: '오늘 1:24 편집',
          collaborators: [
            { id: 'mk', initials: 'MK', color: '#D070BC' },
            { id: 'ps', initials: 'PS', color: '#5BA4FF' },
            { id: 'ys', initials: 'YS', color: '#A78AF8' },
          ],
        },
        {
          id: 'b3',
          type: 'callout',
          icon: '🎯',
          tone: 'primary',
          text: '이번 스프린트는 결제 모듈 v2와 온보딩 리워크가 핵심. PG는 토스 메인 / Stripe fallback으로 합의됨.',
        },
        { id: 'b4', type: 'h2', text: '이번 주 해야 할 작업' },
        {
          id: 'b5',
          type: 'todo',
          text: '결제 모듈 PRD 섹션 3 (에러 케이스) 보강',
          candidate: true,
          candidateReason: 'AI 제안 · Spec Agent가 누락 발견',
          suggestedAgents: ['spec', 'doc'],
          eta: '0.5d',
        },
        {
          id: 'b6',
          type: 'todo',
          text: '토스 SDK — 하이브리드 통합 스파이크',
          candidate: true,
          suggestedAgents: ['code'],
          eta: '1d',
        },
        {
          id: 'b7',
          type: 'todo',
          text: '결제 실패 시나리오 6종 QA 시나리오 작성',
          candidate: true,
          suggestedAgents: ['qa', 'spec'],
          eta: '0.5d',
        },
        {
          id: 'b8',
          type: 'todo',
          text: '로그인 와이어 v3 → 고해상도 시안 + 인터랙션 명세',
          candidate: true,
          suggestedAgents: ['design'],
          eta: '1.5d',
          checked: true,
          assigneeInitials: 'MK',
          assigneeColor: '#D070BC',
          assigneeName: '김민지',
        },
        {
          id: 'b9',
          type: 'todo',
          text: 'API 변경점 가이드 v2.1 — 프론트 팀 공유',
          candidate: true,
          suggestedAgents: ['doc'],
          eta: '0.5d',
        },
      ],
    },
    {
      id: 'prd',
      title: '결제 모듈 PRD',
      emoji: '📄',
      candidateCount: 2,
      blocks: [
        { id: 'p1', type: 'h1', text: '결제 모듈 PRD v0.2' },
        {
          id: 'p2',
          type: 'meta',
          authorInitials: 'JL',
          authorColor: '#8E97E8',
          authorName: '이지수',
          lastEdited: '어제 오후 6:12 편집',
          collaborators: [{ id: 'ps', initials: 'PS', color: '#5BA4FF' }],
        },
        {
          id: 'p3',
          type: 'callout',
          icon: '⚠️',
          tone: 'default',
          text: 'v0.2는 토스 메인 + Stripe fallback 결정 반영본. 검토 의견 2건 미해결.',
        },
        {
          id: 'p4',
          type: 'todo',
          text: '에러 케이스 6종 명세 추가 (PRD §3)',
          candidate: true,
          suggestedAgents: ['spec', 'qa'],
          eta: '0.5d',
        },
        {
          id: 'p5',
          type: 'todo',
          text: '국제 카드 분기 알고리즘 정의',
          candidate: true,
          suggestedAgents: ['spec', 'code'],
          eta: '0.5d',
        },
      ],
    },
    {
      id: 'brief',
      title: 'Design Brief',
      emoji: '🎨',
      candidateCount: 1,
      blocks: [
        { id: 'd1', type: 'h1', text: '온보딩 리워크 브리프' },
        {
          id: 'd2',
          type: 'meta',
          authorInitials: 'MK',
          authorColor: '#D070BC',
          authorName: '김민지',
          lastEdited: '3일 전 편집',
          collaborators: [{ id: 'jl', initials: 'JL', color: '#8E97E8' }],
        },
        {
          id: 'd3',
          type: 'callout',
          icon: '💡',
          tone: 'primary',
          text: '목표: 첫 사용 24시간 안에 핵심 기능 1개 이상 활용. 현 활용률 28% → 50%+.',
        },
        {
          id: 'd4',
          type: 'todo',
          text: '온보딩 3-step 와이어 → 인터랙션 명세',
          candidate: true,
          suggestedAgents: ['design'],
          eta: '1d',
        },
      ],
    },
  ],

  activeDocumentTitle: 'Sprint Notes · W22',
  activeDocumentMeta: '마지막 동기화 오늘 1:24',
  missionCandidateCount: 5,

  missionLanes: [
    {
      id: 'pool',
      label: 'Mission Pool',
      subtitle: '공유 풀 · 누구나 가져갈 수 있어요',
      count: 3,
      color: 'var(--primary)',
    },
    {
      id: 'mine',
      label: '내 작업',
      subtitle: '유승현 · Designer',
      count: 1,
      color: 'var(--success)',
    },
    {
      id: 'others',
      label: '팀원 작업',
      subtitle: '담당자가 있는 팀 미션',
      count: 4,
      color: 'var(--fg-subtle)',
    },
  ],

  workload: [
    {
      memberId: 'ys',
      name: '유승현',
      role: 'Designer',
      initials: 'YS',
      color: '#A78AF8',
      loadDays: 1.0,
      missionCount: 1,
    },
    {
      memberId: 'mk',
      name: '김민지',
      role: 'Designer',
      initials: 'MK',
      color: '#D070BC',
      loadDays: 3.5,
      missionCount: 3,
    },
    {
      memberId: 'ps',
      name: '박성민',
      role: 'Dev',
      initials: 'PS',
      color: '#5BA4FF',
      loadDays: 4.5,
      missionCount: 4,
    },
    {
      memberId: 'yc',
      name: '이영찬',
      role: 'Dev',
      initials: 'YC',
      color: '#4DC8A0',
      loadDays: 5.5,
      missionCount: 4,
    },
  ],

  deadlineMissions: [
    {
      id: 'dm-1',
      title: '결제 모듈 PRD 섹션 3 보강',
      due: '2026-06-10',
      suggestedAgents: ['spec', 'doc'],
      fromDoc: 'Sprint Notes',
    },
    {
      id: 'dm-2',
      title: '토스 SDK 하이브리드 통합 스파이크',
      due: '2026-06-11',
      suggestedAgents: ['code'],
      assigneeInitials: 'PS',
      assigneeColor: '#5BA4FF',
      fromDoc: 'Sprint Notes',
    },
    {
      id: 'dm-3',
      title: '결제 QA 시나리오 6종 작성',
      due: '2026-06-13',
      suggestedAgents: ['qa', 'spec'],
      fromDoc: 'Sprint Notes',
    },
    {
      id: 'dm-4',
      title: '온보딩 3-step 와이어 인터랙션 명세',
      due: '2026-06-14',
      suggestedAgents: ['design'],
      fromDoc: 'Design Brief',
    },
    {
      id: 'dm-5',
      title: 'API 변경점 가이드 v2.1',
      due: '2026-06-18',
      suggestedAgents: ['doc'],
      fromDoc: 'Sprint Notes',
    },
  ],
};
