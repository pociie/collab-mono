/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS, TEAM, MissionDetailModal, MissionReportModal, MISSION_STATUSES */
const { useState: useStateCollab } = React;

// ── Team metadata ─────────────────────────────────────────────────────────────
const COLLAB_TEAM_A = {
  id: 'product', name: 'Product Team', lang: '한국어', accent: '#8E97E8', short: 'PT',
  members: [
    { id: 'js', initials: 'JL', name: '이지수', color: '#8E97E8', status: 'active' },
    { id: 'mk', initials: 'MK', name: '김민지', color: '#D070BC', status: 'busy'   },
    { id: 'ys', initials: 'YS', name: '유승현', color: '#6671C7', status: 'active' },
  ],
};
const COLLAB_TEAM_B = {
  id: 'platform', name: 'Platform API', lang: 'English', accent: '#2C7CD1', short: 'PA',
  members: [
    { id: 'ps', initials: 'PS', name: '박성호',  color: '#3BB371', status: 'active' },
    { id: 'kd', initials: 'KD', name: '김도현',  color: '#2C7CD1', status: 'active' },
    { id: 'am', initials: 'AM', name: 'Alex M.', color: '#6FB5B2' },
  ],
};

// ── Documents ─────────────────────────────────────────────────────────────────
const TEAM_A_DOCS = [
  { id: 'ta-sprint', emoji: '📋', title: 'Sprint W22 노트', updated: '오늘 1:24',
    blocks: [
      { id: 'a-s1',  type: 'h1',      text: '5월 4주차 스프린트 노트' },
      { id: 'a-s2',  type: 'meta',    initials: 'JL', color: '#8E97E8', name: '이지수', last: '오늘 1:24 편집' },
      { id: 'a-s3',  type: 'callout', icon: '🎯', text: '핵심: 결제 모듈 v2 완성 + 온보딩 리워크. PG 토스 메인 / Stripe fallback 합의.' },
      { id: 'a-s4',  type: 'h2',      text: '결정 사항' },
      { id: 'a-s5',  type: 'bullet',  text: 'PG: 토스 메인 → 하이브리드 SDK 방식.' },
      { id: 'a-s6',  type: 'bullet',  text: 'PRD 작성은 Spec Agent 주도.' },
      { id: 'a-s7',  type: 'h2',      text: '이번 주 미션' },
      { id: 'a-s8',  type: 'todo', text: '결제 모듈 PRD §3 보강', missionId: 'ta-m1', agents: ['spec'], eta: '0.5d', due: '2026-05-29', linkedId: 'tb-m1' },
      { id: 'a-s9',  type: 'todo', text: '토스 SDK 하이브리드 스파이크', missionId: 'ta-m2', agents: ['code'], eta: '1d', due: '2026-05-30', status: 'progress' },
      { id: 'a-s10', type: 'todo', text: '결제 실패 QA 시나리오 6종', missionId: 'ta-m3', agents: ['qa', 'spec'], eta: '0.5d', due: '2026-06-01', linkedId: 'tb-m3' },
      { id: 'a-s11', type: 'todo', text: '로그인 와이어 v3 고해상도', missionId: 'ta-m6', agents: ['design'], eta: '1.5d', status: 'done' },
      { id: 'a-s12', type: 'h2',   text: '논의 필요' },
      { id: 'a-s13', type: 'bullet', text: 'webhook 멱등성 처리 — 박성호 의견 수렴 필요.' },
    ],
  },
  { id: 'ta-prd', emoji: '📄', title: '결제 모듈 PRD', updated: '어제 6:12',
    blocks: [
      { id: 'a-p1',  type: 'h1',      text: '결제 모듈 PRD v0.2' },
      { id: 'a-p2',  type: 'meta',    initials: 'JL', color: '#8E97E8', name: '이지수', last: '어제 6:12 편집' },
      { id: 'a-p3',  type: 'callout', icon: '⚠️', text: 'v0.2 토스+Stripe 반영. 검토 의견 2건 미해결.' },
      { id: 'a-p4',  type: 'h2',      text: '1. 개요' },
      { id: 'a-p5',  type: 'p',       text: 'Pebble v2 결제 모듈(pmt-layer)은 토스 메인, Stripe 글로벌 fallback.' },
      { id: 'a-p6',  type: 'h2',      text: '2. 결제 흐름' },
      { id: 'a-p7',  type: 'bullet',  text: '장바구니 → 결제 페이지 (단일 단계)' },
      { id: 'a-p8',  type: 'bullet',  text: '토스 SDK 결제 위젯 렌더링 담당' },
      { id: 'a-p9',  type: 'h2',      text: '3. 에러 케이스 ⚠️ 미완성' },
      { id: 'a-p10', type: 'callout', icon: '🚧', text: '시나리오 4~6 미작성. Spec Agent 보강 미션 진행 중.' },
      { id: 'a-p11', type: 'todo', text: '에러 케이스 6종 명세 (PRD §3)', missionId: 'ta-m4', agents: ['spec'], eta: '0.5d', due: '2026-05-29', linkedId: 'tb-m2' },
      { id: 'a-p12', type: 'todo', text: '국제 카드 분기 알고리즘', missionId: 'ta-m5', agents: ['spec', 'code'], eta: '0.5d', due: '2026-05-31' },
      { id: 'a-p13', type: 'h2',  text: '4. 검증 API' },
      { id: 'a-p14', type: 'code', text: 'POST /api/payments/verify\n{ "orderId": "ord_8H2K9X", "amount": 29900 }' },
    ],
  },
];
const TEAM_B_DOCS = [
  { id: 'tb-sprint', emoji: '📋', title: 'Sprint W22 · Platform', updated: '2h ago',
    blocks: [
      { id: 'b-s1',  type: 'h1',      text: 'Sprint W22 — Platform Team' },
      { id: 'b-s2',  type: 'meta',    initials: 'PS', color: '#3BB371', name: '박성호', last: 'edited 2h ago' },
      { id: 'b-s3',  type: 'callout', icon: '⚡', text: 'Focus: Payment API v2. Toss primary, Stripe fallback. Hybrid SDK confirmed.' },
      { id: 'b-s4',  type: 'h2',      text: 'Decisions' },
      { id: 'b-s5',  type: 'bullet',  text: 'Idempotency key: UUID per request, 24h TTL.' },
      { id: 'b-s6',  type: 'bullet',  text: 'Stripe fallback on Toss timeout > 3s or 5xx.' },
      { id: 'b-s7',  type: 'h2',      text: 'This Week' },
      { id: 'b-s8',  type: 'todo', text: 'Payment API error schema v2', missionId: 'tb-m1', agents: ['code'], eta: '0.5d', due: '2026-05-29', linkedId: 'ta-m1', status: 'progress' },
      { id: 'b-s9',  type: 'todo', text: 'Error case endpoint spec (blocked on PRD §3)', missionId: 'tb-m2', agents: ['doc'], eta: '0.5d', due: '2026-05-30', linkedId: 'ta-m4' },
      { id: 'b-s10', type: 'todo', text: 'QA test suite — payment failures (6 scenarios)', missionId: 'tb-m3', agents: ['qa'], eta: '1d', due: '2026-06-01', linkedId: 'ta-m3' },
      { id: 'b-s11', type: 'todo', text: 'Idempotency key implementation', missionId: 'tb-m4', agents: ['code'], eta: '1.5d', due: '2026-06-02', status: 'progress' },
      { id: 'b-s12', type: 'h2',   text: 'Open Questions' },
      { id: 'b-s13', type: 'bullet', text: 'Circuit breaker between Toss and Stripe?' },
    ],
  },
  { id: 'tb-api', emoji: '📄', title: 'Payment API Spec v2', updated: '1d ago',
    blocks: [
      { id: 'b-a1',  type: 'h1',      text: 'Payment API Spec v2.0' },
      { id: 'b-a2',  type: 'meta',    initials: 'KD', color: '#2C7CD1', name: '김도현', last: 'edited 1d ago' },
      { id: 'b-a3',  type: 'callout', icon: '📌', text: 'Toss primary + Stripe fallback. Glossary: pmt-layer (aligned with PT).' },
      { id: 'b-a4',  type: 'h2',   text: 'Endpoints' },
      { id: 'b-a5',  type: 'code',  text: 'POST /v2/payments/initiate\nPOST /v2/payments/verify\nGET  /v2/payments/:orderId' },
      { id: 'b-a6',  type: 'h2',   text: 'Error Codes' },
      { id: 'b-a7',  type: 'bullet', text: 'E001 — Insufficient balance' },
      { id: 'b-a8',  type: 'bullet', text: 'E002 — Card declined' },
      { id: 'b-a9',  type: 'callout', icon: '🚧', text: 'E004–E006 pending — blocked on Korean PRD §3.' },
      { id: 'b-a10', type: 'todo', text: 'Idempotency key implementation', missionId: 'tb-m4', agents: ['code'], eta: '1.5d', status: 'progress' },
      { id: 'b-a11', type: 'todo', text: 'Webhook retry policy doc', missionId: 'tb-m5', agents: ['doc'], eta: '0.5d' },
    ],
  },
];

// ── Bridge sections (analysis + comments integrated) ──────────────────────────
const BRIDGE_SECTIONS = [
  {
    id: 'sec-1', num: '1', title: '용어 불일치', typeLabel: 'Terminology',
    icon: 'link', color: '#6366f1', statusSummary: '2건 발견 · 1건 해결',
    contexts: [
      { id: 'c1a', status: 'resolved',
        termA: { text: '"결제 모듈"', sub: '결제 모듈 PRD' },
        termB: { text: '"Payment Module"', sub: 'Payment API Spec v2' },
        bridge: 'pmt-layer 수렴 완료' },
      { id: 'c1b', status: 'pending',
        termA: { text: '"멱등성 처리"', sub: 'Sprint W22 노트 — 중복 이벤트 방어 관점' },
        termB: { text: '"Idempotency key"', sub: 'Sprint W22 · Platform — UUID + TTL 구현 관점' },
        bridge: 'TTL 정책 결정 필요' },
    ],
    analysis: [
      '두 팀에서 2건의 용어 불일치가 확인되었습니다. 그 중 1건은 이미 해결되었습니다.',
      '"결제 모듈"과 "Payment Module"은 동일한 기술 레이어(Toss·Stripe 추상화)를 지칭하며, 양 팀 모두 내부 코드명 pmt-layer로 수렴하고 있습니다. 공유 글로서리에 공식 등록하면 모든 문서에서 일관된 용어 사용이 가능합니다.',
      '"멱등성 처리"(Product)와 "Idempotency key"(Platform)는 동일한 기술 패턴이지만 관점이 다릅니다. Product 팀은 비즈니스 관점(중복 webhook 이벤트 방어)에서, Platform 팀은 구현 관점(UUID per request, 24h TTL via Redis)에서 접근합니다. 이 차이를 해소하려면 Product 팀이 Platform의 TTL 정책 제안(24시간)을 비즈니스 요구사항 기준으로 검토하고 수용 여부를 결정해야 합니다.',
    ],
    comments: [
      { id: 'm1', initials: 'YS', name: '유승현', color: '#6671C7', text: '"결제 모듈" ↔ "Payment Module" 용어 일치 확인. pmt-layer를 공유 글로서리에 등록합니다.', time: '2시간 전', lang: '한국어' },
      { id: 'm2', initials: 'PS', name: '박성호', color: '#3BB371', text: 'Confirmed. `pmt-layer` added to shared glossary. Translation approved.', time: '1시간 전', lang: 'English' },
    ],
    actions: [
    ],
  },
  {
    id: 'sec-2', num: '2', title: '개념 공백', typeLabel: 'Concept Gap',
    icon: 'alert-triangle', color: '#ef4444', statusSummary: '1건 · 긴급 블로킹',
    contexts: [
      { id: 'c2a', status: 'critical',
        termA: { text: 'PRD §3 에러 케이스 4~6 미작성', sub: '결제 모듈 PRD' },
        termB: { text: 'E004~E006 구현 전면 블록됨', sub: 'Sprint W22 · Platform' },
        bridge: '⚠ D-day 2026-05-29' },
    ],
    analysis: [
      '현재 1건의 긴급 개념 공백이 두 팀 간 작업 블로킹을 발생시키고 있습니다.',
      'Product 팀의 결제 모듈 PRD 3섹션에 에러 케이스 4~6번이 아직 작성되지 않은 상태입니다. Platform 팀은 이 정의를 기반으로 E004, E005, E006 API 엔드포인트를 구현해야 하므로, 현재 tb-m2 미션 전체가 블록되어 있습니다.',
      '마감일인 2026년 5월 29일까지 해당 섹션이 완성되지 않으면 Platform 팀의 5월 스프린트 목표 달성이 불가합니다. Spec Agent를 통한 긴급 보강을 즉시 시작하고, 초안 완성 즉시 Platform 팀과 공유할 것을 강력히 권장합니다. Product 팀이 §3를 작성하는 동안 Platform 팀은 E001~E003 구현을 선행하여 병렬로 진행할 수 있습니다.',
    ],
    comments: [
      { id: 'm3', initials: 'KD', name: '김도현', color: '#2C7CD1', text: 'Platform API blocked. Need Korean PRD §3 to finalize error schema (E004~E006).', time: '3시간 전', lang: 'English' },
      { id: 'm4', initials: 'YS', name: '유승현', color: '#6671C7', text: 'Spec Agent §3 보강 미션 할당 완료. 내일 오전 10시 초안 완료 목표입니다.', time: '2시간 전', lang: '한국어' },
    ],
    actions: [
      { id: 'a3', label: 'Spec Agent · §3 긴급 착수', done: false, primary: true },
      { id: 'a4', label: 'E001~E003 선행 착수 → PA', done: false },
    ],
  },
  {
    id: 'sec-3', num: '3', title: '미션 정렬', typeLabel: 'Mission Align',
    icon: 'sparkles', color: '#10b981', statusSummary: '2건 · 통합 제안',
    contexts: [
      { id: 'c3a', status: 'suggested',
        termA: { text: 'QA 시나리오 6종 작성 (ta-m3)', sub: 'Sprint W22 노트' },
        termB: { text: 'QA test suite — 6 scenarios (tb-m3)', sub: 'Sprint W22 · Platform' },
        bridge: '공동 미션 통합 권장' },
      { id: 'c3b', status: 'pending',
        termA: { text: '토스 SDK 스파이크 (ta-m2)', sub: 'Sprint W22 노트 — 라우팅 결과 미공유' },
        termB: { text: 'Idempotency key 구현 (tb-m4)', sub: 'Payment API Spec v2 — SDK 결과 의존' },
        bridge: '결과 공유 채널 필요' },
    ],
    analysis: [
      '두 팀의 미션 목록 분석 결과, 2건의 중복 또는 연계 필요 항목이 발견되었습니다.',
      'QA 시나리오 작업(ta-m3, tb-m3)은 동일한 결제 실패 케이스 6종을 대상으로 양 팀이 각각 작성 중입니다. 접근 방식이 다를 경우 불일치한 시나리오가 생성되어 추후 테스트 커버리지 공백이 발생할 수 있습니다. 단일 공동 미션으로 통합하여 Product 팀은 비즈니스 관점의 케이스를, Platform 팀은 API 기술 케이스를 담당하는 분업 구조를 권장합니다.',
      '토스 SDK 하이브리드 스파이크(ta-m2)의 라우팅 구조 결과는 Platform 팀의 Idempotency key 구현(tb-m4) 설계에 직접 영향을 미칩니다. 현재 두 미션은 연계 없이 독립적으로 진행 중입니다. ta-m2의 진척 사항을 Platform 팀과 실시간으로 공유하는 채널을 마련하면 tb-m4의 재작업 가능성을 크게 줄일 수 있습니다.',
    ],
    comments: [
      { id: 'm5', initials: 'PS', name: '박성호', color: '#3BB371', text: 'QA 시나리오 통합에 동의합니다. Platform 측에서 기술 케이스 6건 초안을 내일까지 공유하겠습니다.', time: '1시간 전', lang: '한국어' },
    ],
    actions: [
      { id: 'a5', label: 'QA 공동 미션 생성', done: false, primary: true },
      { id: 'a6', label: 'SDK 스파이크 결과 공유 설정', done: false },
    ],
  },
  {
    id: 'sec-4', num: '4', title: '번역 보조', typeLabel: 'Translation',
    icon: 'activity', color: '#0ea5e9', statusSummary: '2건 · 아키텍처 정렬 필요',
    contexts: [
      { id: 'c4a', status: 'pending',
        termA: { text: '"하이브리드 방식"', sub: 'Sprint W22 노트 — 조건부 라우팅 로직으로 이해' },
        termB: { text: '"Hybrid SDK"', sub: 'Sprint W22 · Platform — 두 SDK 동시 번들링으로 이해' },
        bridge: '아키텍처 해석 불일치' },
      { id: 'c4b', status: 'pending',
        termA: { text: '(한국어 대응 용어 미정의)', sub: '— Product 팀 문서에 개념 부재' },
        termB: { text: '"Circuit breaker"', sub: 'Sprint W22 · Platform — Toss→Stripe 자동 전환 정책' },
        bridge: 'PT 비즈니스 결정 필요' },
    ],
    analysis: [
      '언어 번역 과정에서 기술 용어의 의미 차이가 발생하는 2건을 확인했습니다.',
      '"하이브리드 방식"이라는 표현에 대해 Product 팀은 토스와 Stripe 중 하나를 조건에 따라 선택하는 라우팅 로직으로 이해하는 반면, Platform 팀은 두 SDK를 동시에 번들링하는 아키텍처 구조로 해석하고 있습니다. 이 차이가 실제 구현 방향에 영향을 미칠 수 있으므로 구체적인 기술 정렬 논의가 필요합니다.',
      '"Circuit breaker"는 Platform 팀이 제안한 복원력 패턴으로, Toss 게이트웨이 장애 시 Stripe로 자동 전환하는 메커니즘입니다. 이 개념에 대응하는 한국어 비즈니스 용어가 Product 팀 문서에 존재하지 않아, Product 팀이 이 제안의 비즈니스적 함의를 파악하고 수용 여부를 결정하기 어려운 상황입니다. 번역 문서 작성을 통해 이 격차를 해소할 것을 권장합니다.',
    ],
    comments: [
      { id: 'm6', initials: 'AM', name: 'Alex M.', color: '#6FB5B2', text: '"Hybrid SDK" means both SDKs bundled simultaneously, not a router. Do we need both, or just a conditional router?', time: '30분 전', lang: 'English' },
      { id: 'm7', initials: 'JL', name: '이지수', color: '#8E97E8', text: '라우팅 로직이 맞습니다. 두 SDK를 동시에 쓰는 게 아니라 조건에 따라 하나를 선택하는 방식입니다. 기술 정렬 미팅이 필요하겠네요.', time: '15분 전', lang: '한국어' },
    ],
    actions: [
      { id: 'a7', label: '기술 정렬 미팅 예약', done: false },
      { id: 'a8', label: 'Circuit breaker 번역 문서 생성', done: false },
    ],
  },
];

// ── Task assignments ──────────────────────────────────────────────────────────
const TASKS_INIT = [
  { id: 'tk-1', team: 'A', text: 'PRD §3 에러 케이스 4~6 긴급 작성',           priority: 'critical', agentKind: 'spec', assignee: { initials: 'JL', name: '이지수', color: '#8E97E8' }, due: '05-29', status: 'assigned', insightId: 'sec-2' },
  { id: 'tk-2', team: 'B', text: 'E004~E006 엔드포인트 스펙 수신 후 즉시 착수',  priority: 'critical', agentKind: 'code', assignee: { initials: 'KD', name: '김도현', color: '#2C7CD1' }, due: '05-30', status: 'blocked',  insightId: 'sec-2' },
  { id: 'tk-3', team: 'A', text: '멱등성 TTL 정책 비즈니스 결정 (24h 수용 여부)', priority: 'medium',   agentKind: null,   assignee: { initials: 'JL', name: '이지수', color: '#8E97E8' }, due: '06-01', status: 'pending',  insightId: 'sec-1' },
  { id: 'tk-4', team: 'B', text: 'Circuit breaker SLA 제안서 작성 및 공유',      priority: 'medium',   agentKind: 'doc',  assignee: { initials: 'PS', name: '박성호', color: '#3BB371' }, due: '06-02', status: 'pending',  insightId: 'sec-4' },
  { id: 'tk-5', team: 'shared', text: 'QA 시나리오 통합 공동 미션 생성 (PT + PA)', priority: 'medium', agentKind: 'qa',   assignee: null, due: '06-01', status: 'suggested', insightId: 'sec-3' },
  { id: 'tk-6', team: 'shared', text: 'pmt-layer 공유 글로서리 공식 등록',        priority: 'low',     agentKind: null,   assignee: null, due: '05-28', status: 'done',      insightId: 'sec-1' },
];

// ── Status meta ───────────────────────────────────────────────────────────────
const CTX_STATUS = {
  resolved:  { icon: 'check',          color: '#10b981', label: '해결됨' },
  critical:  { icon: 'alert-triangle', color: '#ef4444', label: '긴급'   },
  suggested: { icon: 'sparkles',       color: '#0ea5e9', label: 'AI 제안' },
  pending:   { icon: 'circle',         color: '#94a3b8', label: '대기'   },
};
const TASK_STATUS = {
  done:      { color: '#10b981', label: '완료'    },
  assigned:  { color: '#6366f1', label: '진행'    },
  blocked:   { color: '#ef4444', label: '블록됨'  },
  pending:   { color: '#f59e0b', label: '대기'    },
  suggested: { color: '#0ea5e9', label: 'AI 제안' },
};
const PRIORITY_COLOR = { critical: '#ef4444', medium: '#f59e0b', low: '#94a3b8' };

const LangChip = ({ lang }) => (
  <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, fontWeight: 600, flexShrink: 0, background: lang === '한국어' ? '#6366f11a' : '#0ea5e91a', color: lang === '한국어' ? '#6366f1' : '#0ea5e9', border: `1px solid ${lang === '한국어' ? '#6366f128' : '#0ea5e928'}` }}>{lang}</span>
);

// ── Document block renderer ───────────────────────────────────────────────────
const CollabDocBlock = ({ block, accentColor, linkedIds }) => {
  const isLinked = linkedIds.has(block.missionId);
  const SC = { progress: '#10b981', done: '#64748b', open: accentColor };
  const sc = SC[block.status || 'open'] || accentColor;
  switch (block.type) {
    case 'h1': return <h1 style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em', margin: '4px 0 8px' }}>{block.text}</h1>;
    case 'h2': return <h2 style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-muted)', marginTop: 14, marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{block.text}</h2>;
    case 'meta': return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 0 9px', borderBottom: '1px solid var(--border)', marginBottom: 9 }}>
        <Avatar initials={block.initials} color={block.color} size={15}/>
        <span style={{ fontSize: 11.5, fontWeight: 500 }}>{block.name}</span>
        <span style={{ fontSize: 10.5, color: 'var(--fg-muted)' }}>· {block.last}</span>
      </div>
    );
    case 'p': return <p style={{ fontSize: 12.5, lineHeight: 1.7, margin: '3px 0' }}>{block.text}</p>;
    case 'bullet': return (
      <div style={{ display: 'flex', gap: 8, fontSize: 12.5, lineHeight: 1.65, padding: '2px 0' }}>
        <span style={{ color: 'var(--fg-muted)', flexShrink: 0 }}>•</span><span>{block.text}</span>
      </div>
    );
    case 'callout': return (
      <div style={{ display: 'flex', gap: 9, padding: '9px 11px', margin: '5px 0', background: 'var(--bg-elev-2)', border: '1px solid var(--border)', borderRadius: 8 }}>
        <span style={{ fontSize: 14, flexShrink: 0 }}>{block.icon}</span>
        <div style={{ fontSize: 12, lineHeight: 1.65 }}>{block.text}</div>
      </div>
    );
    case 'todo': {
      const done = block.status === 'done', inProg = block.status === 'progress';
      return (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, padding: '5px 7px', margin: '2px 0', borderRadius: 7, borderLeft: `3px solid ${sc}`, background: isLinked ? `${accentColor}0a` : 'transparent' }}>
          <span style={{ flexShrink: 0, marginTop: 3, width: 13, height: 13, borderRadius: 3, border: `1.5px solid ${done ? 'var(--success)' : inProg ? sc : 'var(--border-strong)'}`, background: done ? 'var(--success)' : inProg ? `${sc}22` : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {done && <Icon name="check" size={8} color="#fff"/>}
            {inProg && <div style={{ width: 5, height: 5, borderRadius: '50%', background: sc }}/>}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, lineHeight: 1.45, marginBottom: 4, color: done ? 'var(--fg-muted)' : 'var(--fg)', textDecoration: done ? 'line-through' : 'none' }}>{block.text}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
              {(block.agents || []).map(a => AGENTS[a] ? <AgentAvatar key={a} kind={a} size={12}/> : null)}
              {block.eta && <span style={{ fontSize: 10.5, color: 'var(--fg-muted)', fontFamily: 'monospace' }}>{block.eta}</span>}
              {block.due && <span style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>{block.due.slice(5)}</span>}
              {isLinked && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, padding: '1px 5px', borderRadius: 4, fontWeight: 600, background: `${accentColor}15`, color: accentColor, border: `1px solid ${accentColor}28` }}><Icon name="link" size={8}/> 연결됨</span>}
            </div>
          </div>
        </div>
      );
    }
    case 'code': return <pre style={{ margin: '5px 0', padding: '9px 11px', background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 7, fontSize: 10.5, lineHeight: 1.65, overflow: 'auto', fontFamily: 'monospace' }}>{block.text}</pre>;
    default: return null;
  }
};

// ── Team side panel ───────────────────────────────────────────────────────────
const TeamDocPanel = ({ team, docs, linkedMissionIds }) => {
  const [activeDocId, setActiveDocId] = useStateCollab(docs[0].id);
  const doc = docs.find(d => d.id === activeDocId) || docs[0];
  const linkedSet = new Set(linkedMissionIds);
  return (
    <div style={{ width: 280, flexShrink: 0, display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 14, background: 'var(--bg-elev-1)', overflow: 'hidden', height: '100%' }}>
      <div style={{ padding: '11px 13px 10px', background: `${team.accent}0c`, borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, flexShrink: 0, background: `${team.accent}22`, color: team.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 800 }}>{team.short}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{team.name}</div>
            <LangChip lang={team.lang}/>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {team.members.map(m => <Avatar key={m.id} initials={m.initials} color={m.color} size={19} status={m.status}/>)}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 3, padding: '7px 10px', borderBottom: '1px solid var(--border)', background: 'var(--bg-subtle)', flexShrink: 0, flexWrap: 'wrap' }}>
        {docs.map(d => {
          const on = d.id === activeDocId;
          const linked = d.blocks.filter(b => b.type === 'todo' && linkedSet.has(b.missionId)).length;
          return (
            <button key={d.id} onClick={() => setActiveDocId(d.id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 7px', borderRadius: 5, fontSize: 10.5, fontWeight: on ? 600 : 400, fontFamily: 'inherit', cursor: 'pointer', border: `1px solid ${on ? team.accent : 'var(--border)'}`, background: on ? `${team.accent}18` : 'transparent', color: on ? team.accent : 'var(--fg-muted)', transition: 'all 100ms' }}>
              <span>{d.emoji}</span>
              <span style={{ maxWidth: 74, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.title.split(' · ')[0]}</span>
              {linked > 0 && <span style={{ fontSize: 9, fontWeight: 700, color: team.accent, background: `${team.accent}20`, borderRadius: 3, padding: '0 3px' }}>{linked}</span>}
            </button>
          );
        })}
      </div>
      <div style={{ padding: '8px 13px 6px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 600 }}>{doc.emoji} {doc.title}</div>
        <div style={{ fontSize: 10.5, color: 'var(--fg-muted)' }}>{doc.updated}</div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '11px 13px 18px' }}>
        {doc.blocks.map(b => <CollabDocBlock key={b.id} block={b} accentColor={team.accent} linkedIds={linkedSet}/>)}
      </div>
    </div>
  );
};

// ── Task → Mission 어댑터 ─────────────────────────────────────────────────────
const TASK_TEAM_NAMES = { A: 'Product Team', B: 'Platform API', shared: 'Product + Platform' };
const TASK_STATUS_TO_MISSION = {
  done: 'deployed', assigned: 'progress', blocked: 'paused',
  pending: 'discuss', suggested: 'discuss',
};

const taskToMission = (task) => {
  const relatedSec = task.insightId ? BRIDGE_SECTIONS.find(s => s.id === task.insightId) : null;
  const teamMember = TEAM.find(t => t.initials === task.assignee?.initials) || null;
  const contextText = relatedSec
    ? relatedSec.analysis.join('\n\n')
    : `${TASK_TEAM_NAMES[task.team] || 'Team'} 작업 분배 항목입니다.`;
  const categoryByAgent = { spec: 'Spec', design: 'Design', code: 'Code', qa: 'QA', doc: 'Doc', report: 'Report' };
  const mainCategory = categoryByAgent[task.agentKind] || '기타';
  return {
    id:          task.id,
    title:       task.text,
    agents:      task.agentKind ? [task.agentKind] : [],
    owner:       teamMember?.id || null,
    due:         task.due ? `2026-${task.due}` : '',
    initStatus:  TASK_STATUS_TO_MISSION[task.status] || 'discuss',
    teamName:    TASK_TEAM_NAMES[task.team] || '',
    srcDocTitle: relatedSec ? `AI 분석 · ${relatedSec.title}` : null,
    srcDocEmoji: relatedSec ? '🤖' : '',
    srcContext:  relatedSec
      ? relatedSec.analysis.map((text, i) => ({ id: `ctx-${i}`, type: 'p', text }))
      : [],
    templateGoals: [
      {
        goal: task.text,
        category: mainCategory,
        description: [
          relatedSec ? `AI 분석 섹션: ${relatedSec.num}. ${relatedSec.title}` : '',
          `우선순위: ${task.priority === 'critical' ? '긴급' : task.priority === 'medium' ? '보통' : '낮음'}`,
          contextText,
        ].filter(Boolean).join('\n\n'),
      },
      {
        goal: '팀 간 합의 내용과 전달 산출물 정리',
        category: 'Report',
        description: 'Product Team과 Platform API가 같은 내용으로 미션을 다시 볼 수 있도록 결정 사항, 담당 범위, 후속 공유물을 작성합니다.',
      },
    ],
    suggestedObjectives: [
      ...(relatedSec?.actions || []).map(action => ({
        goal: action.label,
        category: action.primary ? mainCategory : 'Report',
        description: `${relatedSec.title} 분석에서 제안된 실행 항목입니다. 완료 조건과 담당 범위를 구체화하세요.`,
      })),
      {
        goal: '관련 문서의 언어/용어 차이를 보고서에 반영',
        category: 'Doc',
        description: '양 팀이 서로 다른 표현으로 이해한 지점을 하나의 용어와 완료 기준으로 정리합니다.',
      },
    ],
  };
};

// ── AI Domain Bridge Card ─────────────────────────────────────────────────────
const AIDomainBridgeCard = ({ tasks, setTasks, onOpenWorkspace }) => {
  const [sectionComments, setSectionComments] = useStateCollab(() => {
    const m = {};
    BRIDGE_SECTIONS.forEach(s => { m[s.id] = s.comments; });
    return m;
  });
  const [replyTexts, setReplyTexts] = useStateCollab({});
  const [addingTask, setAddingTask] = useStateCollab(null);
  const [newTaskText, setNewTaskText] = useStateCollab('');
  const [selectedTask, setSelectedTask] = useStateCollab(null);

  const postComment = (secId, text) => {
    if (!text.trim()) return;
    setSectionComments(prev => ({ ...prev, [secId]: [...(prev[secId] || []), { id: `c-${Date.now()}`, initials: 'YS', name: '유승현', color: '#6671C7', text: text.trim(), time: '방금', lang: '한국어' }] }));
    setReplyTexts(prev => ({ ...prev, [secId]: '' }));
  };

  const addTask = (team) => {
    if (!newTaskText.trim()) return;
    setTasks(prev => [...prev, { id: `tk-${Date.now()}`, team, text: newTaskText.trim(), priority: 'medium', agentKind: null, assignee: null, due: null, status: 'pending' }]);
    setNewTaskText(''); setAddingTask(null);
  };

  const markDone  = (id) => setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'done' } : t));
  const makeMission = (id) => setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'assigned' } : t));

  const criticalCount = tasks.filter(t => t.priority === 'critical' && t.status !== 'done').length;
  const doneCount     = tasks.filter(t => t.status === 'done').length;

  // ── Context pair row ────────────────────────────────────────────────────────
  const ContextPair = ({ ctx, sectionColor }) => {
    const st = CTX_STATUS[ctx.status] || CTX_STATUS.pending;
    const isCritical  = ctx.status === 'critical';
    const isResolved  = ctx.status === 'resolved';
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 0, borderRadius: 9, overflow: 'hidden', border: `1px solid ${isCritical ? '#ef444430' : isResolved ? '#10b98130' : 'var(--border)'}`, marginBottom: 8 }}>
        {/* PT side */}
        <div style={{ padding: '10px 13px', background: '#8E97E806', borderRight: '1px solid var(--border)' }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: '#8E97E8', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>PT · Product Team</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)', marginBottom: 3 }}>{ctx.termA.text}</div>
          <div style={{ fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.45 }}>{ctx.termA.sub}</div>
        </div>
        {/* Status bridge */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '8px 12px', background: isResolved ? '#10b98108' : isCritical ? '#ef444408' : 'var(--bg-subtle)', minWidth: 90 }}>
          <div style={{ width: 26, height: 26, borderRadius: 7, background: `${st.color}18`, border: `1.5px solid ${st.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={st.icon} size={13} color={st.color}/>
          </div>
          <div style={{ fontSize: 10, fontWeight: 700, color: st.color, textAlign: 'center', lineHeight: 1.3 }}>{ctx.bridge}</div>
        </div>
        {/* PA side */}
        <div style={{ padding: '10px 13px', background: '#2C7CD106', borderLeft: '1px solid var(--border)' }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: '#2C7CD1', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>PA · Platform API</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)', marginBottom: 3 }}>{ctx.termB.text}</div>
          <div style={{ fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.45 }}>{ctx.termB.sub}</div>
        </div>
      </div>
    );
  };

  // ── Task card ───────────────────────────────────────────────────────────────
  const TaskCard = ({ task }) => {
    const sm = TASK_STATUS[task.status] || TASK_STATUS.pending;
    const pc = PRIORITY_COLOR[task.priority] || PRIORITY_COLOR.low;
    return (
      <div onClick={() => setSelectedTask(task)} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', borderRadius: 8, background: task.status === 'done' ? 'transparent' : 'var(--bg-subtle)', border: `1px solid ${task.status === 'blocked' ? '#ef444428' : 'var(--border)'}`, opacity: task.status === 'done' ? 0.55 : 1, cursor: 'pointer', transition: 'box-shadow 100ms' }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.12)'; }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: sm.color, flexShrink: 0, marginTop: 5 }}/>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, lineHeight: 1.45, marginBottom: 5, textDecoration: task.status === 'done' ? 'line-through' : 'none', color: task.status === 'done' ? 'var(--fg-muted)' : 'var(--fg)' }}>{task.text}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 3, fontWeight: 600, background: `${pc}15`, color: pc, border: `1px solid ${pc}22` }}>{task.priority === 'critical' ? '긴급' : task.priority === 'medium' ? '보통' : '낮음'}</span>
            {task.agentKind && AGENTS[task.agentKind] && <AgentAvatar kind={task.agentKind} size={13}/>}
            {task.assignee && <Avatar initials={task.assignee.initials} color={task.assignee.color} size={15}/>}
            {task.due && <span style={{ fontSize: 10, color: 'var(--fg-subtle)', fontFamily: 'monospace' }}>{task.due}</span>}
            <span style={{ marginLeft: 'auto', fontSize: 10.5, fontWeight: 600, color: sm.color }}>{sm.label}</span>
          </div>
        </div>
        {task.status !== 'done' && (
          task.status === 'suggested'
            ? <button onClick={e => { e.stopPropagation(); makeMission(task.id); }} style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 5, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', border: '1px solid var(--primary)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, flexShrink: 0 }}>미션 생성</button>
            : <button onClick={e => { e.stopPropagation(); markDone(task.id); }} style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 5, background: 'none', color: 'var(--fg-muted)', border: '1px solid var(--border)', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>완료</button>
        )}
      </div>
    );
  };

  const AddTaskRow = ({ team }) => (
    addingTask === team
      ? <div style={{ display: 'flex', gap: 5 }}>
          <input autoFocus value={newTaskText} onChange={e => setNewTaskText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') addTask(team); if (e.key === 'Escape') setAddingTask(null); }}
            placeholder="작업 내용..." style={{ flex: 1, padding: '5px 9px', fontSize: 12, background: 'var(--bg-elev-1)', border: '1px solid var(--primary)', borderRadius: 6, color: 'var(--fg)', outline: 'none', fontFamily: 'inherit' }}/>
          <button onClick={() => addTask(team)} style={{ padding: '5px 9px', background: 'var(--primary-soft)', border: '1px solid var(--primary)', borderRadius: 6, cursor: 'pointer', display: 'flex' }}><Icon name="check" size={11} color="var(--primary-soft-fg)"/></button>
        </div>
      : <button onClick={() => setAddingTask(team)} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 9px', background: 'none', border: '1px dashed var(--border)', borderRadius: 6, fontSize: 11.5, color: 'var(--fg-muted)', cursor: 'pointer', fontFamily: 'inherit' }}><Icon name="plus" size={11}/> 작업 추가</button>
  );

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 13, overflow: 'hidden', background: 'var(--bg-elev-1)', display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* ── Report header ── */}
      <div style={{ padding: '13px 18px 11px', background: 'var(--bg-elev-2)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--fg-muted)', letterSpacing: '0.07em' }}>AI-BRIDGE · V1.0</span>
          <span style={{fontSize:11,fontWeight:500,color:'var(--success)'}}>AI 분석 완료</span>
          {criticalCount > 0 && <span style={{fontSize:11,fontWeight:500,color:'var(--danger)'}}>긴급 {criticalCount}건</span>}
          <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--fg-muted)' }}>Updated 오늘 15:04</span>
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 3 }}>두 팀 도메인 언어 차이 분석 및 공동 목표 조율 리포트</div>
        <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.5 }}>Product Team(한국어) ↔ Platform API(English) 간 용어·개념·미션 정렬 분석 결과입니다.</div>
      </div>

      {/* ── Stats row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {[
          { label: '담당',     value: 'AI 에이전트',                                       sub: null },
          { label: '분석 항목', value: `${BRIDGE_SECTIONS.length}개`,                      sub: '용어 · 공백 · 미션 · 번역' },
          { label: '처리 완료', value: `${doneCount} / ${tasks.length}`,                   sub: `${tasks.length - doneCount}건 미처리` },
          { label: '상태',     value: criticalCount > 0 ? '조치 필요' : '검토 중',         sub: null, accent: criticalCount > 0 ? '#ef4444' : 'var(--warn)' },
        ].map((s, i) => (
          <div key={i} style={{ padding: '9px 14px', borderRight: i < 3 ? '1px solid var(--border)' : 'none' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--fg-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>{s.label}</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: s.accent || 'var(--fg)' }}>{s.value}</div>
            {s.sub && <div style={{ fontSize: 10.5, color: 'var(--fg-muted)', marginTop: 1 }}>{s.sub}</div>}
          </div>
        ))}
      </div>

      {/* ── Scrollable body ── */}
      <div style={{ flex: 1, overflow: 'auto' }}>
       {BRIDGE_SECTIONS.map((sec, si) => {
          const comments = sectionComments[sec.id] || [];
          const reply    = replyTexts[sec.id] || '';
          return (
            <div key={sec.id}>
              <div style={{ padding: '20px 18px' }}>

                {/* Section title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 7, background: `${sec.color}18`, border: `1.5px solid ${sec.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon name={sec.icon} size={13} color={sec.color}/>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-muted)' }}>{sec.num}.</span>
                      <span style={{ fontSize: 15, fontWeight: 700 }}>{sec.title}</span>
                      <span style={{ fontSize: 10, fontWeight: 600, color: sec.color, background: `${sec.color}12`, border: `1px solid ${sec.color}22`, borderRadius: 4, padding: '1px 6px', letterSpacing: '0.04em' }}>{sec.typeLabel}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', marginTop: 1 }}>{sec.statusSummary}</div>
                  </div>
                </div>

                {/* Context pairs — always visible */}
                {sec.contexts.map(ctx => <ContextPair key={ctx.id} ctx={ctx} sectionColor={sec.color}/>)}

                {/* AI analysis — always visible, flowing text */}
                <div style={{ marginTop: 16, paddingLeft: 14, borderLeft: `4px solid ${sec.color}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Icon name="sparkles" size={12} color={sec.color}/>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: sec.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI 분석</span>
                  </div>
                  {sec.analysis.map((para, pi) => (
                    <p key={pi} style={{ fontSize: 13, lineHeight: 1.82, color: 'var(--fg)', margin: 0 }}>{para}</p>
                  ))}
                </div>

                {/* Section actions */}
                {sec.actions.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 14 }}>
                    {sec.actions.map(a => (
                      <button key={a.id} style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '5px 11px', borderRadius: 7, fontSize: 12, fontFamily: 'inherit', cursor: a.done ? 'default' : 'pointer',
                        fontWeight: 500, transition: 'all 100ms',
                        background: a.done ? 'var(--success-soft)' : a.primary ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
                        color:      a.done ? 'var(--success)'      : a.primary ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                        border:     a.done ? '1px solid var(--success)' : a.primary ? '1px solid var(--primary)' : '1px solid var(--border)',
                        opacity:    a.done ? 0.7 : 1,
                      }}>
                        {a.done && <Icon name="check" size={11}/>}
                        {a.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Inline coordination comments */}
                <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 10 }}>
                    {comments.map(c => (
                      <div key={c.id} style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                        <Avatar initials={c.initials} color={c.color} size={24}/>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                            <span style={{ fontWeight: 600, fontSize: 12.5 }}>{c.name}</span>
                            <span style={{ fontSize: 10.5, color: 'var(--fg-muted)' }}>{c.time}</span>
                            <LangChip lang={c.lang}/>
                          </div>
                          <div style={{ fontSize: 13, lineHeight: 1.65, color: 'var(--fg)' }}>{c.text}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Reply input */}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Avatar initials="YS" color="var(--primary)" size={24}/>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, padding: '0 11px', height: 34 }}>
                      <input
                        value={reply}
                        onChange={e => setReplyTexts(prev => ({ ...prev, [sec.id]: e.target.value }))}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) postComment(sec.id, reply); }}
                        placeholder="이 섹션에 코멘트 작성... (Enter 전송)"
                        style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontSize: 13, color: 'var(--fg)', fontFamily: 'inherit' }}
                      />
                      {reply.trim() && (
                        <button onClick={() => postComment(sec.id, reply)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', display: 'flex', padding: 2, flexShrink: 0 }}>
                          <Icon name="send" size={13}/>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section divider */}
              {si < BRIDGE_SECTIONS.length - 1 && (
                <div style={{ height: 2, background: 'var(--bg-elev-2)', margin: '0 18px' }}/>
              )}
            </div>
          );
        })}

        {/* ── Task distribution ── */}
        <div style={{ height: 2, background: 'var(--bg-elev-2)', margin: '0 18px' }}/>
        <div style={{ padding: '20px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 26, height: 26, borderRadius: 7, background: '#6366f118', border: '1.5px solid #6366f130', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon name="list" size={13} color="#6366f1"/>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-muted)' }}>5.</span>
                <span style={{ fontSize: 15, fontWeight: 700 }}>작업 분배</span>
                <span style={{ fontSize: 10, fontWeight: 600, color: '#6366f1', background: '#6366f112', border: '1px solid #6366f122', borderRadius: 4, padding: '1px 6px', letterSpacing: '0.04em' }}>Task Assign</span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', marginTop: 1 }}>분석 결과 기반 팀별 할당</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
            {[
              { team: 'A', label: 'Product Team', short: 'PT', color: '#8E97E8' },
              { team: 'B', label: 'Platform API',  short: 'PA', color: '#2C7CD1' },
            ].map(({ team, label, short, color }) => (
              <div key={team} style={{ border: `1px solid ${color}28`, borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 11px', background: `${color}0c`, borderBottom: `1px solid ${color}1a` }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 800, color }}>{short}</div>
                  <span style={{ fontWeight: 600, fontSize: 12, color }}>{label}</span>
                  <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--fg-muted)' }}>{tasks.filter(t => t.team === team && t.status !== 'done').length}건</span>
                </div>
                <div style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {tasks.filter(t => t.team === team).map(t => <TaskCard key={t.id} task={t}/>)}
                  <AddTaskRow team={team}/>
                </div>
              </div>
            ))}
          </div>

          <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 11px', background: 'var(--bg-elev-1)', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex' }}>
                <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#8E97E8', border: '2px solid var(--bg-elev-1)', zIndex: 1 }}/>
                <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#2C7CD1', border: '2px solid var(--bg-elev-1)', marginLeft: -5 }}/>
              </div>
              <span style={{ fontWeight: 600, fontSize: 12 }}>공동 작업</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--fg-muted)' }}>{tasks.filter(t => t.team === 'shared' && t.status !== 'done').length}건</span>
            </div>
            <div style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: 5 }}>
              {tasks.filter(t => t.team === 'shared').map(t => <TaskCard key={t.id} task={t}/>)}
              <AddTaskRow team="shared"/>
            </div>
          </div>
        </div>

      </div>

      {/* ── Task detail modal (MissionDetailModal 재사용) ── */}
      {selectedTask && (
        <MissionDetailModal
          key={selectedTask.id}
          mission={taskToMission(selectedTask)}
          onClose={() => setSelectedTask(null)}
          onOpenWorkspace={() => { setSelectedTask(null); onOpenWorkspace?.(); }}
        />
      )}
    </div>
  );
};

// ── Bridge report modal (full 3-column report viewer) ────────────────────────
const SEC_STATUS_META = {
  'sec-1': { label: '해결됨', color: '#10b981' },
  'sec-2': { label: '긴급',   color: '#ef4444' },
  'sec-3': { label: '진행 중', color: '#6366f1' },
  'sec-4': { label: '검토 필요', color: '#f59e0b' },
};
const SECTION_TASK_MAP = {
  'sec-1': ['tk-3', 'tk-6'],
  'sec-2': ['tk-1', 'tk-2'],
  'sec-3': ['tk-5'],
  'sec-4': ['tk-4'],
};

const BridgeReportModal = ({ tasks, setTasks, onClose }) => {
  const [activeSecId, setActiveSecId] = useStateCollab(BRIDGE_SECTIONS[0].id);

  const pending   = tasks.filter(t => t.status !== 'done');
  const doneCount = tasks.filter(t => t.status === 'done').length;

  const confirmAll = () => {
    setTasks(prev => prev.map(t => ({ ...t, status: 'done' })));
    onClose();
  };
  const markDone = (id) => setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'done' } : t));

  const scrollToSection = (secId) => {
    setActiveSecId(secId);
    const el = document.getElementById(`bridge-rpt-${secId}`);
    const container = document.getElementById('bridge-rpt-center');
    if (el && container) container.scrollTo({ top: el.offsetTop - 16, behavior: 'smooth' });
  };

  const criticalCount = tasks.filter(t => t.priority === 'critical' && t.status !== 'done').length;
  const pct = Math.round((doneCount / Math.max(tasks.length, 1)) * 100);

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 200, backdropFilter: 'blur(4px)' }}/>
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 'min(1240px, 96vw)', height: '92vh',
        background: 'var(--bg-elev-1)', border: '1px solid var(--border)',
        borderRadius: 16, boxShadow: '0 32px 96px rgba(0,0,0,0.5)',
        zIndex: 201, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* ── Top bar ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-2)', flexShrink: 0 }}>
          <Icon name="sparkles" size={13} color="var(--fg-muted)"/>
          <span style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}>AI Bridge</span>
          <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>·</span>
          <span style={{ fontSize: 12, fontWeight: 600 }}>두 팀 도메인 언어 차이 분석 및 공동 목표 조율 리포트</span>
          <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>·</span>
          <span style={{ fontSize: 10.5, color: 'var(--fg-muted)', fontFamily: 'monospace' }}>V1.0</span>
          <span style={{fontSize:11,fontWeight:500,color:'var(--success)'}}>AI 분석 완료</span>
          {criticalCount > 0 && <span style={{fontSize:11,fontWeight:500,color:'var(--danger)'}}>긴급 {criticalCount}건</span>}
          <div style={{ flex: 1 }}/>
          <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>Updated 오늘 15:04</span>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer', color: 'var(--fg-muted)', display: 'flex', alignItems: 'center', padding: '4px 8px', gap: 4 }}>
            <Icon name="x" size={12}/><span style={{ fontSize: 11 }}>닫기</span>
          </button>
        </div>

        {/* ── 2-column body ── */}
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '220px 1fr', minHeight: 0, overflow: 'hidden' }}>

          {/* ── Left: section navigation ── */}
          <div style={{ borderRight: '1px solid var(--border)', overflowY: 'auto', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
            <div style={{ padding: '16px 14px 14px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 9, color: 'var(--fg-subtle)', fontFamily: 'monospace', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>AI-BRIDGE · V1.0</div>
              <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.35, marginBottom: 5 }}>두 팀 도메인 언어 차이 분석</div>
              <div style={{ fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: 12 }}>Product Team ↔ Platform API</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
                {[
                  { label: '분석 항목', value: `${BRIDGE_SECTIONS.length}개` },
                  { label: '완료 작업', value: `${doneCount}/${tasks.length}` },
                ].map((s, i) => (
                  <div key={i} style={{ padding: '7px 9px', background: 'var(--bg-elev-1)', borderRadius: 7, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 9.5, color: 'var(--fg-muted)', marginBottom: 2 }}>{s.label}</div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{s.value}</div>
                  </div>
                ))}
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 10, color: 'var(--fg-muted)' }}>작업 진행률</span>
                  <span style={{ fontSize: 10, color: 'var(--fg-muted)', fontFamily: 'monospace' }}>{pct}%</span>
                </div>
                <div style={{ height: 4, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: 'var(--primary)', borderRadius: 999, transition: 'width 400ms' }}/>
                </div>
              </div>
            </div>

            <div style={{ flex: 1, padding: '10px 6px' }}>
              <div style={{ fontSize: 9, color: 'var(--fg-subtle)', padding: '0 8px', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>분석 섹션</div>
              {BRIDGE_SECTIONS.map(sec => {
                const st = SEC_STATUS_META[sec.id] || { label: '대기', color: '#94a3b8' };
                const isActive = activeSecId === sec.id;
                return (
                  <div key={sec.id} onClick={() => scrollToSection(sec.id)} style={{
                    display: 'flex', alignItems: 'flex-start', gap: 8, padding: '9px 8px',
                    borderRadius: 7, cursor: 'pointer', marginBottom: 2,
                    background: isActive ? 'var(--primary-soft)' : 'transparent',
                    transition: 'background 100ms',
                  }}>
                    <div style={{ width: 20, height: 20, borderRadius: 6, flexShrink: 0, marginTop: 1, background: `${sec.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name={sec.icon} size={10} color={sec.color}/>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: isActive ? 600 : 400, color: isActive ? 'var(--primary-soft-fg)' : 'var(--fg)', lineHeight: 1.4 }}>
                        <span style={{ color: 'var(--fg-muted)', marginRight: 4 }}>{sec.num}.</span>{sec.title}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                        <span style={{ fontSize: 9, fontWeight: 700, color: st.color, background: `${st.color}15`, padding: '1px 5px', borderRadius: 3 }}>{st.label}</span>
                        <span style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>{sec.typeLabel}</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Task distribution nav item */}
              <div style={{ height: 1, background: 'var(--border)', margin: '8px 4px' }}/>
              <div style={{ padding: '4px 6px 8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 6px 8px' }}>
                  <div style={{ width: 16, height: 16, borderRadius: 5, background: '#6366f118', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon name="list" size={9} color="#6366f1"/>
                  </div>
                  <span style={{ fontSize: 9, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>작업 분배</span>
                </div>
                {[
                  { team: 'A',      label: 'Product Team', short: 'PT', color: '#8E97E8' },
                  { team: 'B',      label: 'Platform API',  short: 'PA', color: '#2C7CD1' },
                  { team: 'shared', label: '공동 작업',     short: '↔', color: '#6671C7' },
                ].map(({ team, label, short, color }) => {
                  const teamTasks = tasks.filter(t => t.team === team);
                  return (
                    <div key={team} style={{ marginBottom: 8, border: `1px solid ${color}28`, borderRadius: 8, overflow: 'hidden', cursor: 'pointer' }}
                      onClick={() => scrollToSection('task-dist')}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 8px', background: `${color}0d` }}>
                        <div style={{ width: 14, height: 14, borderRadius: 3, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontWeight: 800, color, flexShrink: 0 }}>{short}</div>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color }}>{label}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                        {teamTasks.map((t, i) => {
                          const sm = TASK_STATUS[t.status] || TASK_STATUS.pending;
                          const pc = PRIORITY_COLOR[t.priority] || PRIORITY_COLOR.medium;
                          const isDone = t.status === 'done';
                          return (
                            <div key={t.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, padding: '5px 8px', borderTop: i > 0 ? '1px solid var(--border)' : 'none', opacity: isDone ? 0.45 : 1 }}>
                              <span style={{ width: 5, height: 5, borderRadius: '50%', background: sm.color, flexShrink: 0, marginTop: 3 }}/>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 10.5, lineHeight: 1.4, color: isDone ? 'var(--fg-muted)' : 'var(--fg)', textDecoration: isDone ? 'line-through' : 'none', marginBottom: 2 }}>{t.text}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <span style={{ fontSize: 8.5, padding: '1px 4px', borderRadius: 2, fontWeight: 600, background: `${pc}15`, color: pc, border: `1px solid ${pc}20` }}>
                                    {t.priority === 'critical' ? '긴급' : t.priority === 'medium' ? '보통' : '낮음'}
                                  </span>
                                  {t.due && <span style={{ fontSize: 9, color: 'var(--fg-subtle)', fontFamily: 'monospace' }}>{t.due}</span>}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Center: report document ── */}
          <div id="bridge-rpt-center" style={{ overflowY: 'auto', background: 'var(--bg-subtle)' }}>
            {/* Document header */}
            <div style={{ padding: '30px 38px 22px', background: 'var(--bg-elev-1)', borderBottom: '2px solid var(--bg-elev-2)' }}>
              <div style={{ fontSize: 11, color: 'var(--fg-subtle)', fontFamily: 'monospace', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>AI BRIDGE REPORT · V1.0</div>
              <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 7, lineHeight: 1.3 }}>두 팀 도메인 언어 차이 분석 및 공동 목표 조율 리포트</div>
              <div style={{ fontSize: 13.5, color: 'var(--fg-muted)', lineHeight: 1.6, marginBottom: 14 }}>
                Product Team(한국어) ↔ Platform API(English) 간 용어·개념·미션 정렬 분석 결과입니다.
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{fontSize:11,fontWeight:500,color:'var(--success)'}}>AI 분석 완료</span>
                {criticalCount > 0 && <span style={{fontSize:11,fontWeight:500,color:'var(--danger)'}}>긴급 {criticalCount}건</span>}
                <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>· Updated 오늘 15:04 · AI 에이전트 담당</span>
              </div>
            </div>

            {/* Sections */}
            {BRIDGE_SECTIONS.map((sec, si) => {
              const st = SEC_STATUS_META[sec.id] || { label: '대기', color: '#94a3b8' };
              return (
                <div key={sec.id} id={`bridge-rpt-${sec.id}`}
                  style={{ padding: '28px 38px', background: 'var(--bg-elev-1)', marginTop: 8, borderTop: '1px solid var(--border)' }}>
                  {/* Section title */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: `${sec.color}18`, border: `1.5px solid ${sec.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon name={sec.icon} size={15} color={sec.color}/>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--fg-muted)' }}>{sec.num}.</span>
                        <span style={{ fontSize: 19, fontWeight: 700 }}>{sec.title}</span>
                        <span style={{ fontSize: 10, fontWeight: 600, color: sec.color, background: `${sec.color}12`, border: `1px solid ${sec.color}22`, borderRadius: 4, padding: '2px 7px' }}>{sec.typeLabel}</span>
                        <span style={{ fontSize: 10, fontWeight: 600, color: st.color, background: `${st.color}12`, border: `1px solid ${st.color}22`, borderRadius: 4, padding: '2px 7px' }}>{st.label}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 3 }}>{sec.statusSummary}</div>
                    </div>
                  </div>

                  {/* Context pairs */}
                  <div style={{ marginBottom: 20 }}>
                    {sec.contexts.map(ctx => {
                      const cst = CTX_STATUS[ctx.status] || CTX_STATUS.pending;
                      const isCritical = ctx.status === 'critical';
                      const isResolved = ctx.status === 'resolved';
                      return (
                        <div key={ctx.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', borderRadius: 10, overflow: 'hidden', border: `1px solid ${isCritical ? '#ef444430' : isResolved ? '#10b98130' : 'var(--border)'}`, marginBottom: 8 }}>
                          <div style={{ padding: '12px 15px', background: '#8E97E806', borderRight: '1px solid var(--border)' }}>
                            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#8E97E8', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>PT · Product Team</div>
                            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--fg)', marginBottom: 3 }}>{ctx.termA.text}</div>
                            <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.5 }}>{ctx.termA.sub}</div>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '10px 14px', background: isResolved ? '#10b98108' : isCritical ? '#ef444408' : 'var(--bg-subtle)', minWidth: 106 }}>
                            <div style={{ width: 28, height: 28, borderRadius: 7, background: `${cst.color}18`, border: `1.5px solid ${cst.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Icon name={cst.icon} size={13} color={cst.color}/>
                            </div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: cst.color, textAlign: 'center', lineHeight: 1.3 }}>{ctx.bridge}</div>
                          </div>
                          <div style={{ padding: '12px 15px', background: '#2C7CD106', borderLeft: '1px solid var(--border)' }}>
                            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#2C7CD1', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>PA · Platform API</div>
                            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--fg)', marginBottom: 3 }}>{ctx.termB.text}</div>
                            <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.5 }}>{ctx.termB.sub}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* AI analysis */}
                  <div style={{ paddingLeft: 16, borderLeft: `4px solid ${sec.color}`, display: 'flex', flexDirection: 'column', gap: 10, marginBottom: sec.comments.length > 0 ? 20 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Icon name="sparkles" size={12} color={sec.color}/>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: sec.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI 분석</span>
                    </div>
                    {sec.analysis.map((para, pi) => (
                      <p key={pi} style={{ fontSize: 13.5, lineHeight: 1.88, color: 'var(--fg)', margin: 0 }}>{para}</p>
                    ))}
                  </div>

                  {/* Comments */}
                  {sec.comments.length > 0 && (
                    <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                      {sec.comments.map(c => (
                        <div key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 12 }}>
                          <Avatar initials={c.initials} color={c.color} size={26}/>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
                              <span style={{ fontWeight: 600, fontSize: 12.5 }}>{c.name}</span>
                              <span style={{ fontSize: 10.5, color: 'var(--fg-muted)' }}>{c.time}</span>
                              <LangChip lang={c.lang}/>
                            </div>
                            <div style={{ fontSize: 13.5, lineHeight: 1.65, color: 'var(--fg)' }}>{c.text}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {/* ── Task distribution section (center doc bottom) ── */}
            <div id="bridge-rpt-task-dist"
              style={{ padding: '28px 38px', background: 'var(--bg-elev-1)', marginTop: 8, borderTop: '1px solid var(--border)' }}>
              {/* Section header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: '#6366f118', border: '1.5px solid #6366f130', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon name="list" size={15} color="#6366f1"/>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--fg-muted)' }}>5.</span>
                    <span style={{ fontSize: 19, fontWeight: 700 }}>작업 분배</span>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#6366f1', background: '#6366f112', border: '1px solid #6366f122', borderRadius: 4, padding: '2px 7px' }}>Task Assign</span>
                    <span style={{ fontSize: 10, fontWeight: 600, color: doneCount === tasks.length ? '#10b981' : '#f59e0b', background: doneCount === tasks.length ? '#10b98112' : '#f59e0b12', border: `1px solid ${doneCount === tasks.length ? '#10b98122' : '#f59e0b22'}`, borderRadius: 4, padding: '2px 7px' }}>
                      {doneCount}/{tasks.length} 완료
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 3 }}>분석 결과 기반 팀별 작업 할당 현황</div>
                </div>
              </div>

              {/* AI comment */}
              <div style={{ marginBottom: 20, padding: '14px 16px', background: 'var(--bg-subtle)', borderRadius: 10, border: '1px solid var(--border)', borderLeft: '4px solid #6366f1' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 9 }}>
                  <Icon name="sparkles" size={12} color="#6366f1"/>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI 작업 분배 코멘트</span>
                </div>
                <p style={{ fontSize: 13.5, lineHeight: 1.82, color: 'var(--fg)', margin: '0 0 8px' }}>
                  분석 결과를 기반으로 총 {tasks.length}건의 작업을 각 팀에 배분했습니다. Product Team {tasks.filter(t => t.team === 'A').length}건, Platform API {tasks.filter(t => t.team === 'B').length}건, 공동 작업 {tasks.filter(t => t.team === 'shared').length}건으로 구성됩니다.
                </p>
                <p style={{ fontSize: 13.5, lineHeight: 1.82, color: 'var(--fg)', margin: 0 }}>
                  긴급 작업(PRD §3 에러 케이스 작성 ↔ E004~E006 엔드포인트 구현)은 상호 의존 관계에 있으므로 동시 착수를 권장합니다. Product Team의 §3 완성 즉시 Platform API에 공유하면 블로킹 없이 병렬 진행이 가능합니다. QA 시나리오 통합 미션은 공동 작업으로 분류되어 있으며, 두 팀의 합의 후 단일 미션으로 전환하세요.
                </p>
              </div>

              {/* PT + PA grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                {[
                  { team: 'A', label: 'Product Team', short: 'PT', color: '#8E97E8' },
                  { team: 'B', label: 'Platform API',  short: 'PA', color: '#2C7CD1' },
                ].map(({ team, label, short, color }) => {
                  const teamTasks   = tasks.filter(t => t.team === team);
                  const teamPending = teamTasks.filter(t => t.status !== 'done').length;
                  return (
                    <div key={team} style={{ border: `1px solid ${color}28`, borderRadius: 10, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 12px', background: `${color}0c`, borderBottom: `1px solid ${color}1a` }}>
                        <div style={{ width: 18, height: 18, borderRadius: 4, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 800, color }}>{short}</div>
                        <span style={{ fontWeight: 600, fontSize: 12.5, color }}>{label}</span>
                        <span style={{ marginLeft: 'auto', fontSize: 10.5, color: 'var(--fg-muted)' }}>{teamPending > 0 ? `${teamPending}건 미처리` : '모두 완료'}</span>
                      </div>
                      <div style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {teamTasks.map(t => {
                          const sm = TASK_STATUS[t.status] || TASK_STATUS.pending;
                          const pc = PRIORITY_COLOR[t.priority] || PRIORITY_COLOR.medium;
                          const isDone = t.status === 'done';
                          return (
                            <div key={t.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '7px 9px', borderRadius: 7, background: isDone ? 'transparent' : 'var(--bg-subtle)', border: '1px solid var(--border)', opacity: isDone ? 0.5 : 1 }}>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: sm.color, flexShrink: 0, marginTop: 4 }}/>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 12.5, lineHeight: 1.45, marginBottom: 4, textDecoration: isDone ? 'line-through' : 'none', color: isDone ? 'var(--fg-muted)' : 'var(--fg)' }}>{t.text}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 3, fontWeight: 600, background: `${pc}15`, color: pc, border: `1px solid ${pc}22` }}>
                                    {t.priority === 'critical' ? '긴급' : t.priority === 'medium' ? '보통' : '낮음'}
                                  </span>
                                  {t.assignee && <Avatar initials={t.assignee.initials} color={t.assignee.color} size={14}/>}
                                  {t.due && <span style={{ fontSize: 10, color: 'var(--fg-subtle)', fontFamily: 'monospace' }}>{t.due}</span>}
                                  <span style={{ marginLeft: 'auto', fontSize: 10.5, fontWeight: 600, color: sm.color }}>{sm.label}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Shared tasks */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 12px', background: 'var(--bg-elev-1)', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex' }}>
                    <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#8E97E8', border: '2px solid var(--bg-elev-1)', zIndex: 1 }}/>
                    <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#2C7CD1', border: '2px solid var(--bg-elev-1)', marginLeft: -5 }}/>
                  </div>
                  <span style={{ fontWeight: 600, fontSize: 12.5 }}>공동 작업</span>
                  <span style={{ marginLeft: 'auto', fontSize: 10.5, color: 'var(--fg-muted)' }}>
                    {tasks.filter(t => t.team === 'shared' && t.status !== 'done').length > 0
                      ? `${tasks.filter(t => t.team === 'shared' && t.status !== 'done').length}건 미처리`
                      : '모두 완료'}
                  </span>
                </div>
                <div style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {tasks.filter(t => t.team === 'shared').map(t => {
                    const sm = TASK_STATUS[t.status] || TASK_STATUS.pending;
                    const pc = PRIORITY_COLOR[t.priority] || PRIORITY_COLOR.medium;
                    const isDone = t.status === 'done';
                    return (
                      <div key={t.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '7px 9px', borderRadius: 7, background: isDone ? 'transparent' : 'var(--bg-subtle)', border: '1px solid var(--border)', opacity: isDone ? 0.5 : 1 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: sm.color, flexShrink: 0, marginTop: 4 }}/>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12.5, lineHeight: 1.45, marginBottom: 4, textDecoration: isDone ? 'line-through' : 'none', color: isDone ? 'var(--fg-muted)' : 'var(--fg)' }}>{t.text}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 3, fontWeight: 600, background: `${pc}15`, color: pc, border: `1px solid ${pc}22` }}>
                              {t.priority === 'critical' ? '긴급' : t.priority === 'medium' ? '보통' : '낮음'}
                            </span>
                            {t.due && <span style={{ fontSize: 10, color: 'var(--fg-subtle)', fontFamily: 'monospace' }}>{t.due}</span>}
                            <span style={{ marginLeft: 'auto', fontSize: 10.5, fontWeight: 600, color: sm.color }}>{sm.label}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div style={{ height: 32 }}/>
          </div>

        </div>

        {/* ── Modal footer ── */}
        <div style={{ flexShrink: 0, borderTop: '1px solid var(--border)', padding: '12px 18px', background: 'var(--bg-elev-2)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--fg-muted)', marginRight: 'auto' }}>
            {doneCount}/{tasks.length} 완료 · 미처리 {pending.length}건
          </span>
          <button onClick={onClose} style={{ padding: '7px 16px', borderRadius: 8, fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', background: 'none', color: 'var(--fg-muted)', border: '1px solid var(--border)' }}>
            닫기
          </button>
          <button
            onClick={confirmAll}
            disabled={pending.length === 0}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '7px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600,
              fontFamily: 'inherit', cursor: pending.length === 0 ? 'default' : 'pointer',
              background: pending.length === 0 ? 'var(--bg-subtle)' : 'var(--primary-soft)',
              color: pending.length === 0 ? 'var(--fg-muted)' : 'var(--primary-soft-fg)',
              border: `1px solid ${pending.length === 0 ? 'var(--border)' : 'var(--primary)'}`,
              opacity: pending.length === 0 ? 0.65 : 1, transition: 'all 150ms',
            }}
          >
            <Icon name="send" size={13}/>
            분배 확정
            {pending.length > 0 && (
              <span style={{ fontSize: 10, fontWeight: 700, background: 'var(--danger)', color: '#fff', borderRadius: '50%', width: 17, height: 17, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {pending.length}
              </span>
            )}
          </button>
        </div>

      </div>
    </>
  );
};

// ── Main view ─────────────────────────────────────────────────────────────────
const Collaborate = ({ onOpenWorkspace }) => {
  const [tasks, setTasks] = useStateCollab(TASKS_INIT);
  const [showConfirmModal, setShowConfirmModal] = useStateCollab(false);

  const allLinked = BRIDGE_SECTIONS.flatMap(s => s.contexts.map(c => [c.termA?.missionId, c.termB?.missionId]).flat().filter(Boolean));
  const linkedA = ['ta-m1', 'ta-m2', 'ta-m3', 'ta-m4'];
  const linkedB = ['tb-m1', 'tb-m2', 'tb-m3', 'tb-m4'];

  const pendingCount = tasks.filter(t => t.status !== 'done').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%', minHeight: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Collaborate</h2>
          <div style={{ color: 'var(--fg-muted)', fontSize: 13.5 }}>AI가 두 팀의 도메인 차이를 분석하고 공동 목표를 위한 작업을 조율합니다.</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" icon="link">글로서리 동기화</Button>
          <Button icon="plus">섹션 코멘트 작성</Button>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 12, alignItems: 'stretch' }}>
        <TeamDocPanel team={COLLAB_TEAM_A} docs={TEAM_A_DOCS} linkedMissionIds={linkedA}/>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
          <AIDomainBridgeCard tasks={tasks} setTasks={setTasks} onOpenWorkspace={onOpenWorkspace}/>
          <button
            onClick={() => setShowConfirmModal(true)}
            disabled={pendingCount === 0}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '11px 20px', borderRadius: 10, fontSize: 13.5, fontWeight: 600,
              fontFamily: 'inherit', cursor: pendingCount === 0 ? 'default' : 'pointer',
              background: pendingCount === 0 ? 'var(--bg-subtle)' : 'var(--primary-soft)',
              color: pendingCount === 0 ? 'var(--fg-muted)' : 'var(--primary-soft-fg)',
              border: `1px solid ${pendingCount === 0 ? 'var(--border)' : 'var(--primary)'}`,
              flexShrink: 0, transition: 'all 100ms', opacity: pendingCount === 0 ? 0.6 : 1,
            }}
          >
            <Icon name="send" size={14}/>
            작업 분배 진행
            {pendingCount > 0 && (
              <span style={{ fontSize: 11, fontWeight: 700, background: 'var(--danger)', color: '#fff', borderRadius: '50%', width: 18, height: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {pendingCount}
              </span>
            )}
          </button>
        </div>
        <TeamDocPanel team={COLLAB_TEAM_B} docs={TEAM_B_DOCS} linkedMissionIds={linkedB}/>
      </div>
      {showConfirmModal && (
        <BridgeReportModal
          tasks={tasks}
          setTasks={setTasks}
          onClose={() => setShowConfirmModal(false)}
        />
      )}
    </div>
  );
};

Object.assign(window, { Collaborate });
