/* global React, Icon, Button, Badge, AgentAvatar, AGENTS, MISSIONS, MISSION_PLAN_DATA, MONITOR_GRAPH_DATA, graphology, Sigma, TONE_COL */
const { useEffect: useEffectMonitor, useRef: useRefMonitor, useState: useStateMonitor } = React;

// Sub-agent 작업 조정 - 더 상세하게 보는 모니터링 화면

const MONITOR_AGENT_STATE = [
  { kind: 'spec',   label: 'Spec',   status: 'busy',  task: 'PRD 섹션 3 에러 케이스 정리',       progress: 58, lastRun: '진행 중',  pulse: true  },
  { kind: 'code',   label: 'Code',   status: 'busy',  task: 'SDK 통합 방식 검증 harness 실행',   progress: 44, lastRun: '2분 전',   pulse: true  },
  { kind: 'design', label: 'Design', status: 'wait',  task: 'Fallback UI 방향 입력 대기',        progress: 72, lastRun: '7분 전',   pulse: false },
  { kind: 'qa',     label: 'QA',     status: 'busy',  task: '결제 검증 시나리오 오류 케이스 작성', progress: 63, lastRun: '진행 중',  pulse: true  },
  { kind: 'doc',    label: 'Doc',    status: 'done',  task: 'API 변경점 문서 초안 정리',          progress: 100, lastRun: '12분 전', pulse: false },
  { kind: 'report', label: 'Report', status: 'error', task: '주간 리포트 데이터 소스 확인 필요',  progress: 26, lastRun: '8분 전',   pulse: false },
];

const MONITOR_STATE_LABEL = { busy: '처리 중', wait: '대기', done: '완료', error: '오류' };
const MONITOR_STATE_TONE  = { busy: 'info', wait: 'warn', done: 'success', error: 'danger' };
const MONITOR_STEP_LABEL  = { active: '진행 중', done: '완료', pending: '대기' };
const MONITOR_STEP_TONE   = { active: 'info', done: 'success', pending: 'neutral' };

const MONITOR_AGENT_WORK = {
  spec: [
    { spawnId: 'spec-01', missionId: 'M-1042', goal: '결제 모듈 PRD 완료', stepId: 's3', work: '토스 SDK 에러 코드, 네트워크 타임아웃, 결제 취소 케이스를 PRD 섹션 3에 반영 중입니다.', focus: '요구사항 정합성', tokens: '18.4k', eta: '14분' },
    { spawnId: 'spec-02', missionId: 'M-1039', goal: 'v2.1 API 변경사항 정리', stepId: 'c1', work: '변경 API 목록을 기능 영역별로 분류하고 개발자 레퍼런스 목차를 정리합니다.', focus: '문서 구조화', tokens: '9.7k', eta: '대기' },
  ],
  code: [
    { spawnId: 'code-01', missionId: 'M-1042', goal: '리스크 항목 해소 및 검증', stepId: 's3', work: 'Server-side, Client-side, Hybrid 결제 요청 방식의 보안 검증 harness를 비교 실행합니다.', focus: '보안 경계 검증', tokens: '22.1k', eta: '11분' },
    { spawnId: 'code-02', missionId: 'M-1040', goal: '결제 오류/예외 시나리오 표준화', stepId: 's3', work: '토스 SDK 에러 코드와 HTTP 상태 코드 매핑 테이블을 생성하고 QA 케이스와 연결합니다.', focus: '에러 표준화', tokens: '12.6k', eta: '18분' },
    { spawnId: 'code-03', missionId: 'M-1038', goal: 'iOS 권한 거부 fallback 구현', stepId: 's3', work: '푸시 권한 거부 후 설정 이동 플로우의 상태 전이를 점검합니다.', focus: '상태 전이', tokens: '7.2k', eta: '대기' },
  ],
  design: [
    { spawnId: 'design-01', missionId: 'M-1042', goal: '결제 화면 와이어프레임 검증', stepId: 's4', work: '선택된 결제 화면 시안 B의 오류 메시지, 로딩, 재시도 상태를 정리합니다.', focus: '결제 UX 상태', tokens: '8.1k', eta: '완료' },
    { spawnId: 'design-02', missionId: 'M-1038', goal: 'Fallback UI 방향 선택', stepId: 's2', work: '배너형과 모달형 fallback UI의 주의 환기 강도와 설정 이동 효율을 비교합니다.', focus: '권한 회복 UX', tokens: '6.8k', eta: '입력 대기' },
  ],
  qa: [
    { spawnId: 'qa-01', missionId: 'M-1040', goal: '결제 검증 QA 시나리오 완료', stepId: 's3', work: '카드사 오류, 중복 결제, 네트워크 단절, 결제 검증 실패 케이스를 시나리오로 확장합니다.', focus: '엣지 케이스', tokens: '14.9k', eta: '22분' },
    { spawnId: 'qa-02', missionId: 'M-1042', goal: '비기능 요구사항 검증', stepId: 's5', work: 'PRD 완료 후 실행할 보안/성능 체크리스트 초안을 준비합니다.', focus: '비기능 검증', tokens: '5.4k', eta: '대기' },
  ],
  doc: [
    { spawnId: 'doc-01', missionId: 'M-1039', goal: '레퍼런스 문서 작성', stepId: 'c2', work: 'API v2.1 변경점, 요청/응답 예시, 마이그레이션 노트를 문서 템플릿에 맞춰 정리했습니다.', focus: '레퍼런스 품질', tokens: '11.3k', eta: '완료' },
  ],
  report: [
    { spawnId: 'report-01', missionId: 'M-1037', goal: '주간 리포트 자동 생성', stepId: 'c1', work: 'Slack 발행용 진행률 데이터 소스를 확인하는 중 일부 미션 상태 로그 누락을 감지했습니다.', focus: '데이터 집계', tokens: '4.2k', eta: '확인 필요' },
  ],
};

const MONITOR_AGENT_HISTORY = {
  spec: [
    { time: '14:22', state: 'active', text: 'PRD 섹션 3 에러 케이스 문단을 갱신 중입니다.', missionId: 'M-1042' },
    { time: '14:13', state: 'done', text: '토스 SDK 결제 취소/실패 응답 분류를 완료했습니다.', missionId: 'M-1042' },
    { time: '13:58', state: 'done', text: '결제 플로우 다이어그램 요구사항을 확인했습니다.', missionId: 'M-1042' },
    { time: '13:31', state: 'wait', text: 'API v2.1 변경사항 문서화를 대기열에 등록했습니다.', missionId: 'M-1039' },
  ],
  code: [
    { time: '14:24', state: 'active', text: 'Hybrid 결제 검증 harness를 실행 중입니다.', missionId: 'M-1042' },
    { time: '14:16', state: 'done', text: 'Client-side 금액 변조 케이스를 회귀 시나리오에 추가했습니다.', missionId: 'M-1042' },
    { time: '14:02', state: 'wait', text: '에러 코드 표준 매핑 기준 확인이 필요합니다.', missionId: 'M-1040' },
    { time: '13:46', state: 'done', text: 'iOS 권한 상태 전이 초안을 생성했습니다.', missionId: 'M-1038' },
  ],
  design: [
    { time: '14:11', state: 'wait', text: 'Fallback UI 방향 선택 입력을 기다리고 있습니다.', missionId: 'M-1038' },
    { time: '13:54', state: 'done', text: '결제 화면 시안 B의 오류/로딩 상태를 정리했습니다.', missionId: 'M-1042' },
    { time: '13:28', state: 'done', text: '로그인 화면 와이어 3안을 생성했습니다.', missionId: 'M-1041' },
  ],
  qa: [
    { time: '14:20', state: 'active', text: '네트워크 단절 및 카드사 오류 시나리오를 확장 중입니다.', missionId: 'M-1040' },
    { time: '14:01', state: 'done', text: '정상 결제 플로우 검증 케이스를 완료했습니다.', missionId: 'M-1040' },
    { time: '13:47', state: 'wait', text: 'PRD 섹션 3 완료 후 비기능 검증을 시작합니다.', missionId: 'M-1042' },
  ],
  doc: [
    { time: '14:05', state: 'done', text: 'API v2.1 변경점 초안을 레퍼런스 구조로 정리했습니다.', missionId: 'M-1039' },
    { time: '13:42', state: 'done', text: '요청/응답 예시 문서 템플릿을 생성했습니다.', missionId: 'M-1039' },
    { time: '12:50', state: 'done', text: '마이그레이션 노트 목차를 확정했습니다.', missionId: 'M-1039' },
  ],
  report: [
    { time: '14:08', state: 'error', text: '주간 리포트 데이터 소스 누락을 감지했습니다.', missionId: 'M-1037' },
    { time: '13:51', state: 'done', text: 'Slack 발행 메시지 포맷을 생성했습니다.', missionId: 'M-1037' },
    { time: '13:20', state: 'active', text: '프로젝트 진행률 집계 쿼리를 검증했습니다.', missionId: 'M-1037' },
  ],
};

const MONITOR_FOCUS_AREAS = [
  { label: 'Spec 품질', value: 84, color: '#6671C7' },
  { label: '보안 검증', value: 78, color: '#2C7CD1' },
  { label: 'QA 커버리지', value: 72, color: '#1F9D55' },
  { label: 'UX 상태', value: 61, color: '#B5489E' },
  { label: '문서화', value: 68, color: '#6E7682' },
];

const MONITOR_WORK_AREAS_FALLBACK = [
  { id: 'plan', label: '기획 · Plan', desc: '제품 방향성 및 요구사항 정의', isDefault: true },
  { id: 'design', label: '설계 · Design', desc: '시스템 아키텍처 및 UX 설계', isDefault: true },
  { id: 'front', label: 'Frontend', desc: 'UI 컴포넌트 및 인터페이스', isDefault: true },
  { id: 'back', label: 'Backend', desc: 'API 서버 및 비즈니스 로직', isDefault: true },
  { id: 'data', label: 'Data · AI', desc: '데이터 파이프라인 및 ML', isDefault: false },
  { id: 'devops', label: 'DevOps · Infra', desc: 'CI/CD 및 인프라 관리', isDefault: false },
  { id: 'review', label: '코드 리뷰', desc: '품질 검사 및 피드백', isDefault: false },
  { id: 'doc', label: '문서화', desc: '기술 문서 및 스펙 작성', isDefault: false },
  { id: 'test', label: '테스트', desc: '품질 검증 및 회귀 테스트', isDefault: false },
];

const MONITOR_SCOPE_META_FALLBACK = {
  plan: { label: '기획', color: '#6366f1' },
  spec: { label: '스펙', color: '#8b5cf6' },
  doc: { label: '문서', color: '#64748b' },
  design: { label: '설계', color: '#0ea5e9' },
  review: { label: '리뷰', color: '#f59e0b' },
  front: { label: 'Frontend', color: '#06b6d4' },
  back: { label: 'Backend', color: '#10b981' },
  test: { label: '테스트', color: '#84cc16' },
  refactor: { label: '리팩', color: '#f97316' },
  data: { label: 'Data·AI', color: '#a855f7' },
  devops: { label: 'DevOps', color: '#f43f5e' },
};

const MONITOR_AGENT_SCOPE_FALLBACK = {
  spec: ['plan', 'doc'],
  arch: ['design', 'review', 'plan'],
  code: ['front', 'back'],
  review: ['review', 'test'],
  design: ['design', 'front'],
  qa: ['test', 'review'],
  doc: ['doc', 'plan'],
  report: ['data', 'doc'],
};

const MONITOR_SCOPE_TELEMETRY = {
  spec: {
    plan: { assigned: 58, tasks: 11, context: 82, avgTokens: '18.4k', tokenLoad: 74, skills: [['prd-template', 16], ['user-story', 12]], coordination: 3.1, avgSpawn: '14분', spawnLoad: 68, artifact: 76 },
    doc: { assigned: 42, tasks: 8, context: 69, avgTokens: '12.6k', tokenLoad: 54, skills: [['gap-analysis', 9], ['glossary-ref', 7]], coordination: 2.4, avgSpawn: '10분', spawnLoad: 48, artifact: 84 },
  },
  arch: {
    design: { assigned: 46, tasks: 7, context: 77, avgTokens: '16.8k', tokenLoad: 69, skills: [['diagram-gen', 11], ['c4-model', 8]], coordination: 3.8, avgSpawn: '18분', spawnLoad: 78, artifact: 71 },
    review: { assigned: 29, tasks: 5, context: 64, avgTokens: '10.9k', tokenLoad: 45, skills: [['adr-template', 7], ['complexity-check', 6]], coordination: 2.7, avgSpawn: '13분', spawnLoad: 57, artifact: 66 },
    plan: { assigned: 25, tasks: 4, context: 58, avgTokens: '9.8k', tokenLoad: 39, skills: [['tradeoff-map', 5], ['risk-cut', 4]], coordination: 2.2, avgSpawn: '11분', spawnLoad: 50, artifact: 62 },
  },
  code: {
    front: { assigned: 42, tasks: 13, context: 71, avgTokens: '15.9k', tokenLoad: 66, skills: [['test-gen', 13], ['lint-fix', 9]], coordination: 2.1, avgSpawn: '12분', spawnLoad: 56, artifact: 69 },
    back: { assigned: 58, tasks: 18, context: 79, avgTokens: '22.1k', tokenLoad: 86, skills: [['code-review', 14], ['harness-run', 11]], coordination: 2.9, avgSpawn: '17분', spawnLoad: 76, artifact: 74 },
  },
  review: {
    review: { assigned: 73, tasks: 12, context: 67, avgTokens: '11.4k', tokenLoad: 48, skills: [['code-review', 18], ['security-scan', 9]], coordination: 3.5, avgSpawn: '9분', spawnLoad: 42, artifact: 88 },
    test: { assigned: 27, tasks: 5, context: 59, avgTokens: '8.6k', tokenLoad: 34, skills: [['perf-check', 6], ['regression-map', 5]], coordination: 2.6, avgSpawn: '8분', spawnLoad: 36, artifact: 79 },
  },
  design: {
    design: { assigned: 63, tasks: 10, context: 66, avgTokens: '8.1k', tokenLoad: 34, skills: [['state-matrix', 10], ['visual-compare', 7]], coordination: 3.4, avgSpawn: '11분', spawnLoad: 49, artifact: 72 },
    front: { assigned: 37, tasks: 6, context: 54, avgTokens: '6.8k', tokenLoad: 28, skills: [['ui-spec', 7], ['token-map', 5]], coordination: 2.8, avgSpawn: '9분', spawnLoad: 41, artifact: 67 },
  },
  qa: {
    test: { assigned: 68, tasks: 14, context: 73, avgTokens: '14.9k', tokenLoad: 62, skills: [['scenario-gen', 15], ['regression-map', 11]], coordination: 2.5, avgSpawn: '15분', spawnLoad: 66, artifact: 81 },
    review: { assigned: 32, tasks: 7, context: 61, avgTokens: '9.4k', tokenLoad: 39, skills: [['edge-case', 8], ['nonfunctional', 6]], coordination: 3.0, avgSpawn: '12분', spawnLoad: 52, artifact: 75 },
  },
  doc: {
    doc: { assigned: 76, tasks: 13, context: 70, avgTokens: '11.3k', tokenLoad: 47, skills: [['reference-write', 13], ['markdown-pack', 8]], coordination: 1.8, avgSpawn: '8분', spawnLoad: 34, artifact: 91 },
    plan: { assigned: 24, tasks: 4, context: 52, avgTokens: '7.6k', tokenLoad: 31, skills: [['outline-sync', 4], ['glossary-ref', 4]], coordination: 2.2, avgSpawn: '7분', spawnLoad: 29, artifact: 83 },
  },
  report: {
    data: { assigned: 57, tasks: 8, context: 63, avgTokens: '9.2k', tokenLoad: 38, skills: [['query-check', 9], ['metric-map', 7]], coordination: 2.7, avgSpawn: '13분', spawnLoad: 57, artifact: 64 },
    doc: { assigned: 43, tasks: 6, context: 56, avgTokens: '6.4k', tokenLoad: 26, skills: [['slack-summary', 6], ['weekly-template', 5]], coordination: 2.0, avgSpawn: '10분', spawnLoad: 44, artifact: 78 },
  },
};

const MONITOR_RETIRED_SKILLS_BY_SCOPE = {
  plan: [['old-prd-outline', '14일 미사용'], ['manual-priority-map', '21일 미사용']],
  doc: [['legacy-md-export', '18일 미사용'], ['static-glossary-sync', '25일 미사용']],
  design: [['wireframe-v1', '11일 미사용'], ['image-diff-old', '19일 미사용']],
  review: [['manual-checklist', '9일 미사용'], ['nit-only-review', '16일 미사용']],
  front: [['css-snapshot', '13일 미사용'], ['storybook-v6', '28일 미사용']],
  back: [['mock-server-v1', '17일 미사용'], ['manual-contract-test', '22일 미사용']],
  test: [['csv-testcase-import', '15일 미사용'], ['legacy-regression-pack', '30일 미사용']],
  data: [['sheet-query-audit', '12일 미사용'], ['weekly-csv-rollup', '23일 미사용']],
  devops: [['manual-deploy-note', '20일 미사용'], ['old-ci-log-parser', '31일 미사용']],
};

const MONITOR_COMMUNITY_COLORS = {
  planning: '#2F8FFF',
  core: '#FF6B35',
  automation: '#87D957',
  risk: '#E24AD6',
  validation: '#18C8C8',
  telemetry: '#90A0A8',
  requirements: '#2F8FFF',
  verification: '#18C8C8',
  security: '#E24AD6',
  experience: '#E24AD6',
  documentation: '#90A0A8',
};

const MONITOR_GRAPH_PALETTES = {
  contrast: {
    name: '시안 1 · 대비 강조형',
    desc: '영역 경계가 가장 명확한 운영/모니터링용',
    bg: 'radial-gradient(circle at 50% 52%, #10231b 0%, #07110e 50%, #030708 100%)',
    edge: '#6F8178',
    weakEdge: '#24362F',
    mutedNode: '#50615A',
    regions: [
      { key: 'planning', title: 'Planning / Spec', subtitle: 'High Alignment', docs: 86, x: 30, y: 26, rx: 17, ry: 20, color: '#3B82F6', fill: 'rgba(59,130,246,.16)', text: '#79B7FF' },
      { key: 'core', title: 'Active Focus', subtitle: 'Current Harness Loop', docs: 178, x: 50, y: 51, rx: 28, ry: 25, color: '#FACC15', fill: 'rgba(250,204,21,.20)', text: '#FFE074' },
      { key: 'automation', title: 'Automation Ready', subtitle: 'Medium Alignment', docs: 104, x: 70, y: 31, rx: 19, ry: 20, color: '#84CC16', fill: 'rgba(132,204,22,.16)', text: '#A8F06B' },
      { key: 'risk', title: 'Risk Surface', subtitle: 'Regression Watch', docs: 96, x: 72, y: 67, rx: 20, ry: 17, color: '#A855F7', fill: 'rgba(168,85,247,.16)', text: '#C99DFF' },
      { key: 'validation', title: 'Validation', subtitle: 'Coverage Work', docs: 56, x: 31, y: 70, rx: 16, ry: 17, color: '#22D3EE', fill: 'rgba(34,211,238,.15)', text: '#67F3FF' },
    ],
  },
};

const MONITOR_GRAPH_PERCENT_SCALE = 8;

const monitorPaletteAreas = (palette) => palette.regions.map(region => ({
  id: region.key,
  label: region.title,
  sub: region.subtitle,
  docs: region.docs,
  color: region.color,
  fill: region.fill,
  text: region.text,
  x: (region.x - 50) / MONITOR_GRAPH_PERCENT_SCALE,
  y: -(region.y - 50) / MONITOR_GRAPH_PERCENT_SCALE,
  rx: region.rx / MONITOR_GRAPH_PERCENT_SCALE,
  ry: region.ry / MONITOR_GRAPH_PERCENT_SCALE,
  xPct: region.x,
  yPct: region.y,
  rxPct: region.rx,
  ryPct: region.ry,
  labelX: region.key === 'automation' || region.key === 'risk' ? 83 : 2,
  labelY: ({ planning: 18, core: 43, validation: 70, automation: 25, risk: 60 }[region.key] || 50),
}));

const MONITOR_FALLBACK_DOC_GRAPH = [
  { id: 'D-0528-A', title: '결제 모듈 PRD v0.3', date: '2026-05-28', area: 'Spec', community: 'requirements', citations: 142, x: 0, y: 0, size: 18, score: 96, missionId: 'M-1042', agent: 'spec' },
  { id: 'D-0528-B', title: 'SDK 보안 검증 로그', date: '2026-05-28', area: 'Security', community: 'security', citations: 118, x: 0.95, y: -0.48, size: 15, score: 91, missionId: 'M-1042', agent: 'code' },
  { id: 'D-0527-A', title: '결제 QA 오류 케이스', date: '2026-05-27', area: 'QA', community: 'verification', citations: 96, x: -1.05, y: 0.58, size: 14, score: 84, missionId: 'M-1040', agent: 'qa' },
  { id: 'D-0526-A', title: 'Fallback UI 결정 기록', date: '2026-05-26', area: 'UX', community: 'experience', citations: 82, x: 1.78, y: 0.92, size: 13, score: 76, missionId: 'M-1038', agent: 'design' },
  { id: 'D-0525-A', title: 'API v2.1 변경 노트', date: '2026-05-25', area: 'Docs', community: 'documentation', citations: 68, x: -2.05, y: -0.86, size: 12, score: 71, missionId: 'M-1039', agent: 'doc' },
  { id: 'D-0524-A', title: '주간 리포트 데이터맵', date: '2026-05-24', area: 'Report', community: 'telemetry', citations: 54, x: 2.82, y: -1.2, size: 11, score: 63, missionId: 'M-1037', agent: 'report' },
  { id: 'D-0522-A', title: '로그인 와이어 3안', date: '2026-05-22', area: 'UX', community: 'experience', citations: 39, x: -3.08, y: 1.5, size: 10, score: 58, missionId: 'M-1041', agent: 'design' },
  { id: 'D-0520-A', title: 'OpenAPI 예제 스냅샷', date: '2026-05-20', area: 'Docs', community: 'documentation', citations: 34, x: 3.35, y: 1.72, size: 10, score: 52, missionId: 'M-1039', agent: 'doc' },
];

const MONITOR_FALLBACK_DOC_EDGES = [
  { source: 'D-0528-A', target: 'D-0528-B', type: 'applies harness', color: 'rgba(142,151,232,0.52)', size: 1.8 },
  { source: 'D-0528-A', target: 'D-0527-A', type: 'validated by', color: 'rgba(59,179,113,0.44)', size: 1.5 },
  { source: 'D-0528-B', target: 'D-0526-A', type: 'shares context', color: 'rgba(208,112,188,0.36)', size: 1.2 },
  { source: 'D-0527-A', target: 'D-0525-A', type: 'cites', color: 'rgba(142,155,179,0.34)', size: 1.1 },
  { source: 'D-0526-A', target: 'D-0522-A', type: 'shares authors', color: 'rgba(208,112,188,0.42)', size: 1.1 },
  { source: 'D-0525-A', target: 'D-0520-A', type: 'cites', color: 'rgba(142,155,179,0.34)', size: 1.1 },
  { source: 'D-0524-A', target: 'D-0528-B', type: 'monitors', color: 'rgba(199,119,0,0.42)', size: 1.3 },
  { source: 'D-0524-A', target: 'D-0520-A', type: 'shares context', color: 'rgba(142,155,179,0.30)', size: 1.0 },
];

const MONITOR_DOC_GRAPH = typeof MONITOR_GRAPH_DATA !== 'undefined' ? MONITOR_GRAPH_DATA.nodes : MONITOR_FALLBACK_DOC_GRAPH;
const MONITOR_DOC_EDGES = typeof MONITOR_GRAPH_DATA !== 'undefined' ? MONITOR_GRAPH_DATA.edges : MONITOR_FALLBACK_DOC_EDGES;
const MONITOR_GRAPH_FOG_REGIONS = typeof MONITOR_GRAPH_DATA !== 'undefined' ? MONITOR_GRAPH_DATA.fogRegions : [
  { label: 'Optimization candidate range', description: 'security / verification 문서 중 relevance 82 이상', xPct: 44, yPct: 61, rxPct: 24, ryPct: 18, count: 3 },
];

const monitorGetMission = (id) => {
  const missions = typeof MISSIONS !== 'undefined' ? MISSIONS : [];
  return missions.find(m => m.id === id) || { id, title: '미션 정보 없음', status: 'wait', due: '-' };
};

const monitorGetStep = (missionId, stepId) => {
  const plans = typeof MISSION_PLAN_DATA !== 'undefined' ? MISSION_PLAN_DATA : {};
  const steps = plans[missionId]?.steps || [];
  return steps.find(s => s.id === stepId) || null;
};

const MONITOR_GRAPH_FILTERS = [
  {
    id: 'relevance',
    label: 'Active Focus',
    test: node => node.score >= 82,
    regions: [
      { x: -0.25, y: 0.34, rx: 1.15, ry: 0.86, xPct: 42, yPct: 58, rxPct: 21, ryPct: 16, weight: 0.94 },
      { x: 0.56, y: -0.36, rx: 0.84, ry: 0.64, xPct: 54, yPct: 43, rxPct: 16, ryPct: 12, weight: 0.72 },
      { x: -1.18, y: -0.02, rx: 0.62, ry: 0.46, xPct: 31, yPct: 49, rxPct: 12, ryPct: 9, weight: 0.48 },
    ],
  },
  {
    id: 'reuse',
    label: 'Reuse Potential',
    test: node => node.reuseScore >= 72 || node.citations >= 72,
    regions: [
      { x: -0.05, y: 0.02, rx: 1.04, ry: 0.74, xPct: 48, yPct: 50, rxPct: 19, ryPct: 14, weight: 0.96 },
      { x: 1.18, y: 0.28, rx: 0.62, ry: 0.44, xPct: 63, yPct: 57, rxPct: 12, ryPct: 9, weight: 0.54 },
    ],
  },
  {
    id: 'risk',
    label: 'Risk Surface',
    test: node => node.riskScore >= 72 || node.community === 'risk',
    regions: [
      { x: 0.95, y: -0.58, rx: 1.12, ry: 0.78, xPct: 58, yPct: 41, rxPct: 22, ryPct: 15, weight: 0.86 },
      { x: -0.72, y: 0.78, rx: 1.18, ry: 0.82, xPct: 38, yPct: 61, rxPct: 23, ryPct: 17, weight: 0.68 },
      { x: 1.85, y: 0.94, rx: 0.48, ry: 0.38, xPct: 70, yPct: 65, rxPct: 10, ryPct: 8, weight: 0.36 },
    ],
  },
];

const MONITOR_CLUSTER_AREAS = [
  {
    id: 'cluster-a',
    label: 'Planning / Spec',
    sub: 'High Alignment',
    docs: 86,
    color: MONITOR_COMMUNITY_COLORS.planning,
    x: -1.18,
    y: -1.18,
    rx: 0.9,
    ry: 0.96,
    xPct: 37,
    yPct: 28,
    rxPct: 17,
    ryPct: 19,
    labelX: 9,
    labelY: 22,
  },
  {
    id: 'cluster-b',
    label: 'Automation Ready',
    sub: 'Medium Alignment',
    docs: 104,
    color: MONITOR_COMMUNITY_COLORS.automation,
    x: 1.12,
    y: -0.98,
    rx: 0.96,
    ry: 0.92,
    xPct: 64,
    yPct: 31,
    rxPct: 18,
    ryPct: 18,
    labelX: 83,
    labelY: 30,
  },
  {
    id: 'cluster-core',
    label: 'Active Focus',
    sub: 'Current Harness Loop',
    docs: 178,
    color: MONITOR_COMMUNITY_COLORS.core,
    x: -0.05,
    y: 0.12,
    rx: 1.44,
    ry: 1.16,
    xPct: 48,
    yPct: 52,
    rxPct: 27,
    ryPct: 24,
    labelX: 10,
    labelY: 49,
  },
  {
    id: 'cluster-c',
    label: 'Risk Surface',
    sub: 'Regression Watch',
    docs: 96,
    color: MONITOR_COMMUNITY_COLORS.risk,
    x: 1.35,
    y: 1.0,
    rx: 0.98,
    ry: 0.84,
    xPct: 68,
    yPct: 67,
    rxPct: 19,
    ryPct: 17,
    labelX: 83,
    labelY: 67,
  },
  {
    id: 'cluster-low',
    label: 'Validation',
    sub: 'Coverage Work',
    docs: 56,
    color: MONITOR_COMMUNITY_COLORS.validation,
    x: -1.28,
    y: 1.16,
    rx: 0.72,
    ry: 0.66,
    xPct: 34,
    yPct: 73,
    rxPct: 14,
    ryPct: 13,
    labelX: 10,
    labelY: 77,
  },
];

const monitorNodeColor = (node, muted = false, palette = MONITOR_GRAPH_PALETTES.contrast) => {
  const region = palette.regions.find(r => r.key === (node.status === 'active' ? 'core' : node.community));
  const base = node.status === 'active'
    ? (palette.regions.find(r => r.key === 'core') || region)?.color
    : region?.color || palette.mutedNode;
  if (!muted) return base;
  return palette.mutedNode;
};

const monitorEdgeColor = (muted = false, active = false, palette = MONITOR_GRAPH_PALETTES.contrast) => {
  if (active) return palette.edge;
  return muted ? '#202221' : palette.weakEdge;
};

const monitorBuildSelectedPath = (selectedId) => {
  const nodes = new Set([selectedId]);
  const edges = new Set();
  let cursor = selectedId;

  for (let depth = 0; depth < 12; depth += 1) {
    const edgeIndex = MONITOR_DOC_EDGES.findIndex(edge => edge.source === cursor);
    if (edgeIndex < 0) break;
    const edge = MONITOR_DOC_EDGES[edgeIndex];
    edges.add(`e-${edgeIndex}`);
    nodes.add(edge.source);
    nodes.add(edge.target);
    cursor = edge.target;
  }

  MONITOR_DOC_EDGES.forEach((edge, index) => {
    if (edge.target === selectedId || edge.source === selectedId) {
      edges.add(`e-${index}`);
      nodes.add(edge.source);
      nodes.add(edge.target);
    }
  });

  return { nodes, edges };
};

const monitorBuildPathTimeline = (selectedId) => {
  const edgeBySource = new Map(MONITOR_DOC_EDGES.map((edge, index) => [edge.source, { ...edge, edgeKey: `e-${index}` }]));
  const parentChain = [];
  let cursor = selectedId;

  for (let depth = 0; depth < 14; depth += 1) {
    const incomingIndex = MONITOR_DOC_EDGES.findIndex(edge => edge.target === cursor);
    if (incomingIndex < 0) break;
    const edge = MONITOR_DOC_EDGES[incomingIndex];
    const parent = MONITOR_DOC_GRAPH.find(node => node.id === edge.source);
    if (!parent || parentChain.find(node => node.id === parent.id)) break;
    parentChain.unshift(parent);
    cursor = parent.id;
  }

  const selected = MONITOR_DOC_GRAPH.find(node => node.id === selectedId);
  const childChain = [];
  cursor = selectedId;

  for (let depth = 0; depth < 14; depth += 1) {
    const edge = edgeBySource.get(cursor);
    if (!edge) break;
    const child = MONITOR_DOC_GRAPH.find(node => node.id === edge.target);
    if (!child || child.id === selectedId || childChain.find(node => node.id === child.id)) break;
    childChain.push(child);
    cursor = child.id;
  }

  return [...parentChain, selected, ...childChain].filter(Boolean);
};

const monitorGetScopeMeta = (scopeId) => (
  (window.PRESET_SCOPE_META && window.PRESET_SCOPE_META[scopeId]) ||
  MONITOR_SCOPE_META_FALLBACK[scopeId] ||
  { label: scopeId, color: '#8E97E8' }
);

const monitorGetTeamWorkAreas = () => {
  const preset = window.COLLAB_TEAM_PRESET || {};
  const workAreas = preset.workAreas || window.PRESET_WORK_AREAS || MONITOR_WORK_AREAS_FALLBACK;
  return workAreas;
};

const monitorNormalizePresetAgent = (agent) => {
  const kind = agent.id;
  const builtIn = AGENTS[kind] || {};
  return {
    id: kind,
    kind,
    label: builtIn.name || agent.name.replace(/\s*Agent$/i, ''),
    name: agent.name,
    color: agent.color || builtIn.color || '#8E97E8',
    icon: agent.icon || 'settings',
    role: agent.role,
    scope: agent.scope || [],
    skills: agent.skills || [],
    presetOnly: !MONITOR_AGENT_STATE.some(item => item.kind === kind),
  };
};

const monitorBuildScopeAgents = () => {
  const presetAgents = ((window.COLLAB_TEAM_PRESET || {}).agents || window.PRESET_TEAM_AGENTS || []).map(monitorNormalizePresetAgent);
  const presetById = new Map(presetAgents.map(agent => [agent.id, agent]));
  const agents = MONITOR_AGENT_STATE.map(state => {
    const preset = presetById.get(state.kind);
    return {
      id: state.kind,
      kind: state.kind,
      label: (AGENTS[state.kind] || {}).name || state.label,
      name: preset?.name || `${state.label} Agent`,
      color: preset?.color || (AGENTS[state.kind] || {}).color || '#8E97E8',
      icon: preset?.icon || 'settings',
      role: preset?.role || state.task,
      status: state.status,
      pulse: state.pulse,
      scope: preset?.scope?.length ? preset.scope : (MONITOR_AGENT_SCOPE_FALLBACK[state.kind] || []),
      skills: preset?.skills?.length ? preset.skills : [],
      presetOnly: false,
    };
  });
  presetAgents.forEach(agent => {
    if (!agents.some(item => item.id === agent.id)) agents.push(agent);
  });
  return agents;
};

const monitorScopeHash = (agentId, scopeId, index = 0) => (
  `${agentId}-${scopeId}`.split('').reduce((sum, char) => sum + char.charCodeAt(0), 37 + index * 13)
);

const monitorParseMinutes = (value) => {
  const match = String(value || '').match(/\d+/);
  return match ? Number(match[0]) : 0;
};

const monitorBuildTrend = (baseValue, variance, hash, clampMin, clampMax) => (
  Array.from({ length: 7 }, (_, index) => {
    const wave = ((hash + index * 17) % (variance * 2 + 1)) - variance;
    const drift = index > 4 ? Math.round(variance * 0.35) : index - 2;
    return Math.max(clampMin, Math.min(clampMax, baseValue + wave + drift));
  })
);

const monitorBuildSkillState = (metric, scopeId, hash) => {
  if (metric.skillState) return metric.skillState;
  const current = (metric.skills || []).map(([name, count], index) => ({
    name,
    count,
    share: Math.max(28, Math.min(100, count * 6 + 16 - index * 4)),
  }));
  const retired = (MONITOR_RETIRED_SKILLS_BY_SCOPE[scopeId] || [['legacy-scope-rule', '20일 미사용']])
    .slice(0, 2)
    .map(([name, lastUsed]) => ({ name, lastUsed }));
  return { current, retired, saturation: Math.max(42, Math.min(94, 52 + (hash % 35))) };
};

const monitorGetScopeMetric = (agentId, scopeId, index = 0) => {
  const explicit = MONITOR_SCOPE_TELEMETRY[agentId]?.[scopeId];
  const base = monitorScopeHash(agentId, scopeId, index);
  const metric = explicit || {
    assigned: Math.max(18, Math.min(64, 24 + ((base + index * 11) % 38))),
    tasks: 3 + ((base + index) % 8),
    context: 48 + ((base + index * 7) % 34),
    avgTokens: `${(6.2 + ((base + index * 3) % 120) / 10).toFixed(1)}k`,
    tokenLoad: 28 + ((base + index * 5) % 52),
    skills: [['scope-router', 3 + (base % 8)], ['artifact-read', 2 + ((base + index) % 7)]],
    coordination: (1.5 + ((base + index) % 24) / 10).toFixed(1),
    avgSpawn: `${7 + ((base + index * 2) % 12)}분`,
    spawnLoad: 28 + ((base + index * 9) % 50),
    artifact: 54 + ((base + index * 4) % 36),
  };
  const spawnMinutes = monitorParseMinutes(metric.avgSpawn);
  return {
    ...metric,
    blocked: metric.blocked ?? (1 + (base % 5)),
    skillState: monitorBuildSkillState(metric, scopeId, base),
    spawnTrend: metric.spawnTrend || monitorBuildTrend(spawnMinutes || 9, 4, base, 3, 28),
    artifactTrend: metric.artifactTrend || monitorBuildTrend(metric.artifact || 62, 9, base + 11, 18, 98),
  };
};

const MonitorFocusBars = () => (
  <div style={{border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg-elev-2)', padding: 14}}>
    <div className="h-stack between" style={{marginBottom: 14}}>
      <h3 style={{fontSize: 15, fontWeight: 700}}>엔지니어링 초점</h3>
      <span style={{fontSize:11,color:'var(--fg-muted)'}}>Harness</span>
    </div>
    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px 18px'}}>
      {MONITOR_FOCUS_AREAS.map(area => (
        <div key={area.label}>
          <div className="h-stack between" style={{marginBottom: 6}}>
            <span style={{fontSize: 12, color: 'var(--fg-muted)'}}>{area.label}</span>
            <span className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{area.value}%</span>
          </div>
          <div style={{height: 6, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${area.value}%`, background: area.color, borderRadius: 999}}/>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const MonitorAgentScopeMark = ({ agent, size = 30, pulse = false }) => {
  if (AGENTS[agent.kind]) return <AgentAvatar kind={agent.kind} size={size} pulse={pulse}/>;
  return (
    <div style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: agent.color,
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}>
      <Icon name={agent.icon || 'settings'} size={Math.max(12, size * 0.46)}/>
    </div>
  );
};

const MonitorScopeDistributionBar = ({ rows }) => {
  const total = rows.reduce((sum, row) => sum + row.metric.assigned, 0) || 1;
  return (
    <div style={{display: 'flex', height: 9, borderRadius: 999, overflow: 'hidden', background: 'var(--bg-inset)', border: '1px solid var(--border)'}}>
      {rows.map(row => (
        <div
          key={row.scopeId}
          title={`${row.meta.label} ${row.metric.assigned}%`}
          style={{
            width: `${(row.metric.assigned / total) * 100}%`,
            background: row.meta.color,
            minWidth: 10,
            transition: 'width 520ms cubic-bezier(.22,1,.36,1), filter 220ms var(--ease)',
          }}
        />
      ))}
    </div>
  );
};

const MonitorScopeMetricBar = ({ value, color, pulseKey }) => {
  const [width, setWidth] = useStateMonitor(0);
  useEffectMonitor(() => {
    setWidth(0);
    const frame = requestAnimationFrame(() => setWidth(Math.min(100, value)));
    return () => cancelAnimationFrame(frame);
  }, [value, pulseKey]);
  return (
    <div style={{height: 6, borderRadius: 999, overflow: 'hidden', background: 'var(--bg-inset)', border: '1px solid var(--border)'}}>
      <div style={{
        height: '100%',
        width: `${width}%`,
        background: color,
        boxShadow: `0 0 12px ${color}66`,
        transition: 'width 680ms cubic-bezier(.22,1,.36,1)',
      }}/>
    </div>
  );
};

const MonitorScopeSparkline = ({ values, color, suffix = '', pulseKey }) => {
  const [drawn, setDrawn] = useStateMonitor(false);
  useEffectMonitor(() => {
    setDrawn(false);
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, [values.join(','), pulseKey]);
  const width = 104;
  const height = 38;
  const pad = 5;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const points = values.map((value, index) => {
    const x = pad + index * ((width - pad * 2) / Math.max(1, values.length - 1));
    const y = height - pad - ((value - min) / range) * (height - pad * 2);
    return [x, y];
  });
  const path = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const latest = values[values.length - 1];
  const previous = values[values.length - 2] ?? latest;
  const delta = latest - previous;
  return (
    <div style={{display: 'grid', gridTemplateColumns: '1fr 42px', gap: 6, alignItems: 'center'}}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{width: '100%', height: 38, display: 'block'}}>
        <path d={`M ${pad} ${height - pad} H ${width - pad}`} stroke="rgba(255,255,255,0.09)" strokeWidth="1"/>
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={drawn ? 0 : 100}
          style={{transition: 'stroke-dashoffset 760ms cubic-bezier(.22,1,.36,1)'}}
        />
        {points.map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r={index === points.length - 1 ? 2.7 : 1.7} fill={index === points.length - 1 ? color : 'rgba(255,255,255,0.36)'}/>
        ))}
      </svg>
      <div style={{textAlign: 'right'}}>
        <div className="mono" style={{fontSize: 12, color: 'var(--fg)'}}>{latest}{suffix}</div>
        <div className="mono" style={{fontSize: 10.5, color: delta > 0 ? 'var(--warn)' : delta < 0 ? 'var(--success)' : 'var(--fg-subtle)'}}>
          {delta > 0 ? '+' : ''}{delta}{suffix}
        </div>
      </div>
    </div>
  );
};

const MonitorScopeSkillState = ({ metric, color, pulseKey }) => (
  <div className="v-stack gap-2">
    <div className="v-stack gap-1">
      <div className="section-title" style={{fontSize: 9.5, letterSpacing: '0.04em'}}>자주 사용</div>
      {(metric.skillState.current || []).slice(0, 2).map(skill => (
        <div key={skill.name}>
          <div style={{minWidth: 0}}>
            <div className="h-stack between" style={{marginBottom: 4, gap: 6}}>
              <span className="u-truncate" style={{fontSize: 11.5, color: 'var(--fg-muted)'}}>{skill.name}</span>
              <span className="mono" style={{fontSize: 10.5, color}}>{skill.count}</span>
            </div>
            <MonitorScopeMetricBar value={skill.share} color={color} pulseKey={`${pulseKey}-${skill.name}`}/>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const MonitorAgentScopeTelemetry = () => {
  const [selectedAgentId, setSelectedAgentId] = useStateMonitor('code');
  const workAreas = monitorGetTeamWorkAreas();
  const agents = monitorBuildScopeAgents();
  const selectedAgent = agents.find(agent => agent.id === selectedAgentId) || agents[0];
  const selectedRows = (selectedAgent.scope.length ? selectedAgent.scope : MONITOR_AGENT_SCOPE_FALLBACK[selectedAgent.kind] || [])
    .map((scopeId, index) => ({
      scopeId,
      meta: monitorGetScopeMeta(scopeId),
      metric: monitorGetScopeMetric(selectedAgent.id, scopeId, index),
    }));
  const totalTasks = selectedRows.reduce((sum, row) => sum + row.metric.tasks, 0);
  const avgContext = selectedRows.length
    ? Math.round(selectedRows.reduce((sum, row) => sum + row.metric.context, 0) / selectedRows.length)
    : 0;
  const avgArtifact = selectedRows.length
    ? Math.round(selectedRows.reduce((sum, row) => sum + row.metric.artifact, 0) / selectedRows.length)
    : 0;
  const blockedTotal = selectedRows.reduce((sum, row) => sum + row.metric.blocked, 0);

  return (
    <div className="card" style={{padding: 18}}>
      <div className="h-stack between" style={{marginBottom: 14, alignItems: 'flex-start', gap: 16}}>
        <div>
          <h3 style={{fontSize: 16, fontWeight: 700, marginBottom: 4}}>작업 범주별 에이전트 지표</h3>
          <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55}}>
            팀 프리셋에서 허용한 작업 범주 기준으로 에이전트별 컨텍스트, 토큰, 스킬 상태, 조정/차단 비용을 비교합니다.
          </div>
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: '230px minmax(0, 1fr)', gap: 16, alignItems: 'stretch'}}>
        <div style={{border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg-elev-2)', padding: 10}}>
          <div className="section-title" style={{margin: '2px 2px 10px'}}>에이전트</div>
          <div className="v-stack gap-2">
            {agents.map(agent => {
              const selected = agent.id === selectedAgent.id;
              const scopeCount = agent.scope.length || (MONITOR_AGENT_SCOPE_FALLBACK[agent.kind] || []).length;
              return (
                <button
                  key={agent.id}
                  onClick={() => setSelectedAgentId(agent.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    minHeight: 48,
                    padding: '8px 9px',
                    borderRadius: 8,
                    border: `1px solid ${selected ? agent.color : 'var(--border)'}`,
                    background: selected ? `${agent.color}18` : 'transparent',
                    color: 'var(--fg)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    textAlign: 'left',
                    transform: selected ? 'translateX(2px)' : 'translateX(0)',
                    transition: 'transform 180ms var(--ease), border-color 180ms var(--ease), background 180ms var(--ease)',
                  }}
                >
                  <MonitorAgentScopeMark agent={agent} size={28} pulse={agent.pulse}/>
                  <span style={{minWidth: 0, flex: 1}}>
                    <span style={{display: 'block', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                      {agent.label} Agent
                    </span>
                    <span style={{display: 'block', fontSize: 11.5, color: 'var(--fg-muted)'}}>
                      {scopeCount}개 범주
                    </span>
                  </span>
                  {agent.presetOnly && <span style={{fontSize:10.5,color:'var(--fg-subtle)'}}>preset</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{minWidth: 0, border: '1px solid var(--border)', borderRadius: 10, background: 'var(--bg-elev-2)', padding: 14}}>
          <div className="h-stack between" style={{gap: 12, alignItems: 'flex-start', marginBottom: 14}}>
            <div className="h-stack gap-3" style={{minWidth: 0}}>
              <MonitorAgentScopeMark agent={selectedAgent} size={36} pulse={selectedAgent.pulse}/>
              <div style={{minWidth: 0}}>
                <div className="h-stack gap-2" style={{marginBottom: 4, flexWrap: 'wrap'}}>
                  <h3 style={{fontSize: 15, fontWeight: 700}}>{selectedAgent.name}</h3>
                  <span style={{fontSize:11,color:selectedAgent.presetOnly ? 'var(--fg-subtle)' : 'var(--info)'}}>{selectedAgent.presetOnly ? 'preset scope' : 'live telemetry'}</span>
                </div>
                <div className="u-truncate" style={{fontSize: 12, color: 'var(--fg-muted)'}}>{selectedAgent.role}</div>
              </div>
            </div>
          </div>

          <div style={{marginBottom: 14}}>
            <div className="section-title" style={{marginBottom: 8}}>할당 범주 분포</div>
            <MonitorScopeDistributionBar rows={selectedRows}/>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px 22px', marginTop: 12}}>
              {selectedRows.map(row => (
                <div key={row.scopeId} className="h-stack gap-2" style={{minWidth: 0}}>
                  <span style={{width: 9, height: 9, borderRadius: 3, background: row.meta.color, flexShrink: 0}}/>
                  <span style={{fontSize: 12.5, color: 'var(--fg)', fontWeight: 500}}>{row.meta.label}</span>
                  <span className="mono" style={{fontSize: 12.5, color: 'var(--fg-subtle)', fontVariantNumeric: 'tabular-nums', fontWeight: 600}}>{row.metric.assigned}%</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{overflowX: 'auto'}}>
            <div style={{minWidth: 980}}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '150px 170px minmax(230px, 1fr) 104px 120px 120px',
                gap: 10,
                padding: '0 8px 8px',
                color: 'var(--fg-subtle)',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}>
                <span>작업 범주</span>
                <span>컨텍스트 / 평균 토큰</span>
                <span>스킬 상태</span>
                <span>조정 / 차단</span>
                <span>spawn 추세</span>
                <span>artifact 추세</span>
              </div>

              <div className="v-stack gap-2">
                {selectedRows.map(row => (
                  <div key={`${selectedAgent.id}-${row.scopeId}`} style={{
                    display: 'grid',
                    gridTemplateColumns: '150px 170px minmax(230px, 1fr) 104px 120px 120px',
                    gap: 10,
                    alignItems: 'center',
                    padding: 10,
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-inset)',
                    animation: 'scope-row-in 260ms var(--ease) both',
                  }}>
                    <div style={{minWidth: 0}}>
                      <div className="h-stack gap-2">
                        <span style={{width: 8, height: 8, borderRadius: 999, background: row.meta.color, flexShrink: 0}}/>
                        <span style={{fontSize: 13, fontWeight: 700, color: 'var(--fg)'}}>{row.meta.label}</span>
                      </div>
                    </div>
                    <div>
                      <div className="h-stack between" style={{marginBottom: 5}}>
                        <span style={{fontSize: 11.5, color: 'var(--fg-muted)'}}>context {row.metric.context}%</span>
                        <span className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{row.metric.avgTokens}</span>
                      </div>
                      <MonitorScopeMetricBar value={row.metric.context} color={row.meta.color} pulseKey={`${selectedAgent.id}-${row.scopeId}-context`}/>
                      <div style={{marginTop: 5}}>
                        <MonitorScopeMetricBar value={row.metric.tokenLoad} color="var(--primary)" pulseKey={`${selectedAgent.id}-${row.scopeId}-tokens`}/>
                      </div>
                    </div>
                    <MonitorScopeSkillState metric={row.metric} color={row.meta.color} pulseKey={`${selectedAgent.id}-${row.scopeId}`}/>
                    <div>
                      <div className="mono" style={{fontSize: 13, color: 'var(--fg)', marginBottom: 4}}>{row.metric.coordination}회</div>
                      <span style={{fontSize:11,fontWeight:500,color:row.metric.blocked >= 4 ? 'var(--warn)' : 'var(--fg-subtle)'}}>차단 {row.metric.blocked}회</span>
                    </div>
                    <MonitorScopeSparkline values={row.metric.spawnTrend} color={row.meta.color} suffix="분" pulseKey={`${selectedAgent.id}-${row.scopeId}-spawn`}/>
                    <MonitorScopeSparkline values={row.metric.artifactTrend} color="#FACC15" suffix="%" pulseKey={`${selectedAgent.id}-${row.scopeId}-artifact`}/>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const MonitorHarnessFogContext = ({ doc, mission }) => {
  const goals = [];
  Object.entries(MONITOR_AGENT_WORK).forEach(([agent, items]) => {
    items.forEach((it) => { if (it.missionId === mission.id) goals.push({ ...it, agent }); });
  });
  const missionCount = 1;
  return (
    <div style={{
      position: 'relative', overflow: 'hidden', borderRadius: 10,
      border: '1px solid rgba(142,151,232,0.24)',
      background: [
        'linear-gradient(135deg, rgba(142,151,232,0.16), rgba(44,124,209,0.06) 48%, rgba(59,179,113,0.10))',
        'radial-gradient(ellipse at 28% 35%, rgba(255,255,255,0.18), transparent 42%)',
        'radial-gradient(ellipse at 72% 68%, rgba(142,151,232,0.18), transparent 48%)',
        'var(--bg-elev-2)',
      ].join(', '),
      padding: 14,
    }}>
      <div style={{ position: 'absolute', inset: -20, background: 'repeating-linear-gradient(100deg, rgba(255,255,255,0.045) 0 2px, transparent 2px 18px)', filter: 'blur(10px)', opacity: 0.55, pointerEvents: 'none' }}/>
      <div style={{ position: 'relative' }}>
        <div className="h-stack between" style={{ marginBottom: 10 }}>
          <span className="section-title">문서 상세</span>
          <span className="mono" style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>{doc.id}</span>
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35, marginBottom: 6 }}>{doc.title}</div>
        <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: 12 }}>{mission.id} · {mission.title}</div>

        <div className="h-stack gap-2" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 999, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)' }}>
            <Icon name="folder" size={11} /> Mission {missionCount}건
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', color: 'var(--fg-muted)' }}>
            <Icon name="sparkles" size={11} /> Goal {goals.length}개
          </span>
          <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)', alignSelf: 'center' }}>{doc.area} · {doc.date}</span>
        </div>

        <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
          Goal · 에이전트 workflow
        </div>
        {goals.length === 0 ?
        <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', padding: '10px 0' }}>이 문서에 연결된 진행 중 Goal이 없습니다.</div> :
        <div className="col-scroll v-stack gap-2" style={{ maxHeight: 360, overflowY: 'auto', paddingRight: 2 }}>
          {goals.map((g) => {
            const a = AGENTS[g.agent] || { name: g.agent, color: '#8E97E8' };
            return (
              <div key={g.spawnId} style={{ borderRadius: 9, border: '1px solid var(--border)', background: 'rgba(10,12,18,0.45)', padding: '9px 10px' }}>
                <div className="h-stack gap-2" style={{ marginBottom: 5 }}>
                  <AgentAvatar kind={g.agent} size={16} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: a.color }}>{a.name}</span>
                  <span className="mono" style={{ marginLeft: 'auto', fontSize: 9.5, color: 'var(--fg-subtle)' }}>{g.eta}</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg)', lineHeight: 1.4, marginBottom: 4 }}>{g.goal}</div>
                <div style={{ fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.6, marginBottom: 6 }}>{g.work}</div>
                <div className="h-stack gap-2" style={{ flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 9.5, fontWeight: 600, padding: '2px 7px', borderRadius: 6, background: a.color + '1e', color: a.color }}>{g.focus}</span>
                  <span className="mono" style={{ fontSize: 9.5, color: 'var(--fg-subtle)', alignSelf: 'center' }}>{g.tokens} ctx</span>
                </div>
              </div>);
          })}
        </div>}
      </div>
    </div>);
};

const MonitorGraphFallback = ({ activeFilter, selectedDoc, onSelectDoc }) => {
  const toSvg = (node) => ({ x: 380 + node.x * 88, y: 180 + node.y * 62 });

  return (
    <svg viewBox="0 0 760 360" role="img" aria-label="Harness engineering document graph" style={{width: '100%', height: 360, display: 'block'}}>
      <rect x="0" y="0" width="760" height="360" rx="10" fill="#020707"/>
      <g>
        {MONITOR_DOC_EDGES.slice(0, 900).map(edge => {
          const source = MONITOR_DOC_GRAPH.find(n => n.id === edge.source);
          const target = MONITOR_DOC_GRAPH.find(n => n.id === edge.target);
          if (!source || !target) return null;
          const muted = activeFilter && (!activeFilter.test(source) || !activeFilter.test(target));
          const a = toSvg(source);
          const b = toSvg(target);
          return (
            <line
              key={`${edge.source}-${edge.target}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={monitorEdgeColor(muted)}
              strokeWidth={Math.max(0.2, edge.size * 0.58)}
              opacity="1"
            />
          );
        })}

        {MONITOR_DOC_GRAPH.map(node => {
          const color = monitorNodeColor(node, activeFilter && !activeFilter.test(node));
          const { x, y } = toSvg(node);
          const selected = selectedDoc?.id === node.id;
          return (
            <g key={node.id} onClick={() => onSelectDoc(node)} style={{cursor: 'pointer'}}>
              <circle cx={x} cy={y} r={selected ? node.size + 3 : node.size} fill={color} stroke={selected ? '#fff' : 'rgba(0,0,0,0.45)'} strokeWidth={selected ? 2 : 0.7}/>
            </g>
          );
        })}
      </g>
      </svg>
  );
};

const MonitorYellowFogOverlay = ({ filter, projectedRegions }) => {
  const label = filter?.label || MONITOR_GRAPH_FOG_REGIONS[0]?.label || 'Focus';
  const regions = projectedRegions || filter?.regions || MONITOR_GRAPH_FOG_REGIONS;
  return (
  <svg aria-hidden="true" style={{
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    mixBlendMode: 'screen',
    zIndex: 4,
  }}>
    <defs>
      <filter id="monitor-yellow-fog" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="7"/>
      </filter>
      <radialGradient id="monitor-yellow-fog-gradient">
        <stop offset="0%" stopColor="rgba(255,122,56,0.50)"/>
        <stop offset="52%" stopColor="rgba(255,205,77,0.25)"/>
        <stop offset="100%" stopColor="rgba(243,196,74,0)"/>
      </radialGradient>
    </defs>
      {regions.map((region, index) => {
        const alpha = 0.32 + (region.weight || 0.5) * 0.50;
        return (
      <g key={`${label}-${index}`}>
        <ellipse
          cx={region.cx}
          cy={region.cy}
          rx={region.rx}
          ry={region.ry}
          fill="url(#monitor-yellow-fog-gradient)"
          opacity={alpha}
          filter="url(#monitor-yellow-fog)"
        />
      </g>
        );
      })}
  </svg>
  );
};

const MonitorClusterAreaOverlay = ({ projectedAreas }) => (
  <svg aria-hidden="true" style={{
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    mixBlendMode: 'screen',
    zIndex: 3,
  }}>
    <defs>
      <filter id="monitor-cluster-fog" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="5.2"/>
      </filter>
    </defs>
    {projectedAreas.map(area => {
      const leftLabel = area.labelX < area.xPct;
      const lineStartX = leftLabel ? area.labelPx + 108 : area.labelPx - 18;
      const lineEndX = area.cx + (leftLabel ? -area.rx * 0.72 : area.rx * 0.72);
      const lineY = area.labelPy + 18;
      return (
        <g key={area.id}>
          <radialGradient id={`cluster-gradient-${area.id}`}>
            <stop offset="0%" stopColor={area.color} stopOpacity="0.54"/>
            <stop offset="48%" stopColor={area.color} stopOpacity="0.22"/>
            <stop offset="100%" stopColor={area.color} stopOpacity="0"/>
          </radialGradient>
          <ellipse
            cx={area.cx}
            cy={area.cy}
            rx={area.rx}
            ry={area.ry}
            fill={`url(#cluster-gradient-${area.id})`}
            filter="url(#monitor-cluster-fog)"
          />
          <path
            d={`M ${lineStartX} ${lineY} L ${lineEndX} ${lineY}`}
            fill="none"
            stroke={area.color}
            strokeWidth="1"
            opacity="0.72"
          />
          <rect
            x={area.labelPx}
            y={area.labelPy}
            width="126"
            height="72"
            rx="12"
            fill="rgba(5, 15, 17, 0.64)"
            stroke={area.color}
            strokeWidth="1"
          />
          <text x={area.labelPx + 63} y={area.labelPy + 24} textAnchor="middle" fill={area.color} fontSize="13" fontWeight="700">{area.label}</text>
          <text x={area.labelPx + 63} y={area.labelPy + 43} textAnchor="middle" fill={area.color} fontSize="11" fontWeight="600">({area.sub})</text>
          <text x={area.labelPx + 63} y={area.labelPy + 60} textAnchor="middle" fill={area.color} fontSize="11" fontWeight="700">{area.docs} docs</text>
        </g>
      );
    })}
  </svg>
);

const MonitorSigmaDocumentGraph = ({ activeFilter, selectedDoc, onSelectDoc, palette }) => {
  const containerRef = useRefMonitor(null);
  const graphRef = useRefMonitor(null);
  const rendererRef = useRefMonitor(null);
  const activeFilterRef = useRefMonitor(activeFilter);
  const paletteRef = useRefMonitor(palette);
  const [overlayProjection, setOverlayProjection] = useStateMonitor({ areas: [], regions: [] });

  activeFilterRef.current = activeFilter;
  paletteRef.current = palette;

  const updateOverlayProjection = () => {
    const renderer = rendererRef.current;
    const container = containerRef.current;
    if (!renderer || !container) return;
    const rect = container.getBoundingClientRect();
    const projectEllipse = item => {
      const center = renderer.graphToViewport({ x: item.x || 0, y: item.y || 0 });
      const rxPoint = renderer.graphToViewport({ x: (item.x || 0) + (item.rx || 0.8), y: item.y || 0 });
      const ryPoint = renderer.graphToViewport({ x: item.x || 0, y: (item.y || 0) + (item.ry || 0.6) });
      return {
        ...item,
        cx: center.x,
        cy: center.y,
        rx: Math.max(18, Math.abs(rxPoint.x - center.x)),
        ry: Math.max(14, Math.abs(ryPoint.y - center.y)),
        labelPx: ((item.labelX ?? 10) / 100) * rect.width,
        labelPy: ((item.labelY ?? 20) / 100) * rect.height,
      };
    };
    setOverlayProjection({
      areas: monitorPaletteAreas(paletteRef.current).map(projectEllipse),
      regions: (activeFilterRef.current?.regions || []).map(projectEllipse),
    });
  };

  useEffectMonitor(() => {
    if (!containerRef.current || typeof graphology === 'undefined' || typeof Sigma === 'undefined') return undefined;

    const graph = new graphology.Graph({ multi: true });
    MONITOR_DOC_GRAPH.forEach(node => {
      graph.addNode(node.id, {
        ...node,
        label: node.title,
        color: monitorNodeColor(node, activeFilter && !activeFilter.test(node), palette),
        size: node.id === selectedDoc?.id ? node.size + 4 : node.size,
      });
    });
    MONITOR_DOC_EDGES.forEach((edge, index) => {
      graph.addEdgeWithKey(`e-${index}`, edge.source, edge.target, {
        label: edge.type,
        color: monitorEdgeColor(false, false, palette),
        size: Math.max(0.18, edge.size * 0.62),
      });
    });

    const renderer = new Sigma(graph, containerRef.current, {
      labelColor: { color: getComputedStyle(document.documentElement).getPropertyValue('--fg').trim() || '#E7E8EC' },
      labelFont: 'Inter, Pretendard, sans-serif',
      labelSize: 12,
      edgeColor: 'attribute',
      renderEdgeLabels: false,
      defaultEdgeColor: monitorEdgeColor(false, false, palette),
      defaultNodeColor: palette.mutedNode,
      labelRenderedSizeThreshold: 13,
      minCameraRatio: 0.28,
      maxCameraRatio: 4,
      zIndex: true,
    });

    graphRef.current = graph;
    renderer.on('clickNode', ({ node }) => {
      onSelectDoc(graph.getNodeAttributes(node));
    });

    rendererRef.current = renderer;
    updateOverlayProjection();
    const camera = renderer.getCamera();
    camera.on('updated', updateOverlayProjection);
    window.addEventListener('resize', updateOverlayProjection);

    return () => {
      camera.removeListener?.('updated', updateOverlayProjection);
      window.removeEventListener('resize', updateOverlayProjection);
      renderer.kill();
      graphRef.current = null;
      rendererRef.current = null;
    };
  }, []);

  useEffectMonitor(() => {
    const renderer = rendererRef.current;
    const graph = graphRef.current;
    if (!renderer || !graph) return;
    const path = monitorBuildSelectedPath(selectedDoc?.id);
    graph.forEachNode((node, attrs) => {
      const source = MONITOR_DOC_GRAPH.find(d => d.id === attrs.id);
      const baseSize = source?.size || attrs.size;
      const filteredOut = activeFilter && source && !activeFilter.test(source);
      const inPath = path.nodes.has(attrs.id);
      graph.setNodeAttribute(node, 'size', attrs.id === selectedDoc?.id ? baseSize + 2.2 : inPath ? baseSize + 0.9 : baseSize);
      graph.setNodeAttribute(node, 'color', monitorNodeColor(source || attrs, filteredOut && !inPath, palette));
      graph.setNodeAttribute(node, 'zIndex', attrs.id === selectedDoc?.id ? 3 : inPath ? 2 : 0);
    });
    graph.forEachEdge((edgeKey, attrs, source, target) => {
      const sourceNode = MONITOR_DOC_GRAPH.find(n => n.id === source);
      const targetNode = MONITOR_DOC_GRAPH.find(n => n.id === target);
      const filteredOut = activeFilter && (!sourceNode || !targetNode || !activeFilter.test(sourceNode) || !activeFilter.test(targetNode));
      const inPath = path.edges.has(edgeKey);
      graph.setEdgeAttribute(edgeKey, 'color', monitorEdgeColor(filteredOut && !inPath, inPath, palette));
      graph.setEdgeAttribute(edgeKey, 'size', inPath ? Math.max(1.1, attrs.size * 2.2) : filteredOut ? 0.18 : Math.max(0.22, attrs.size));
    });
    renderer.refresh();
    updateOverlayProjection();
  }, [activeFilter?.id, selectedDoc?.id, palette.name]);

  if (typeof graphology === 'undefined' || typeof Sigma === 'undefined') {
    return <MonitorGraphFallback activeFilter={activeFilter} selectedDoc={selectedDoc} onSelectDoc={onSelectDoc}/>;
  }

  return (
    <div style={{
      position: 'relative',
      height: 560,
      borderRadius: 10,
      overflow: 'hidden',
      background: palette.bg,
      border: '1px solid rgba(71,118,94,0.26)',
    }}>
      <svg viewBox="0 0 760 360" aria-hidden="true" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none'}}>
        <defs>
          <radialGradient id="monitor-core-glow" cx="50%" cy="55%" r="58%">
            <stop offset="0%" stopColor="rgba(255,107,53,0.26)"/>
            <stop offset="42%" stopColor="rgba(255,205,77,0.09)"/>
            <stop offset="100%" stopColor="rgba(32,164,119,0)"/>
          </radialGradient>
        </defs>
        <ellipse cx="380" cy="205" rx="305" ry="150" fill="url(#monitor-core-glow)"/>
      </svg>
      <div ref={containerRef} style={{position: 'absolute', inset: 0, zIndex: 1}}/>
      <MonitorClusterAreaOverlay projectedAreas={overlayProjection.areas}/>
      {activeFilter && <MonitorYellowFogOverlay filter={activeFilter} projectedRegions={overlayProjection.regions}/>}
      <div style={{
        position: 'absolute',
        left: 12,
        bottom: 12,
        display: 'flex',
        gap: 6,
        flexWrap: 'wrap',
        maxWidth: '70%',
        pointerEvents: 'none',
        zIndex: 5,
      }}>
        {[
          ...palette.regions.map(region => [region.title, region.color, 'node']),
          ['Strong Connection', palette.edge, 'strong'],
          ['Weak Connection', palette.weakEdge, 'weak'],
        ].map(([key, color, type]) => (
          <span key={key} className="chip" style={{height: 24, fontSize: 10.5, background: 'rgba(2, 8, 11, 0.62)', borderColor: 'rgba(255,255,255,0.10)'}}>
            {type === 'node'
              ? <span className="dot" style={{background: color, boxShadow: `0 0 10px ${color}`}}/>
              : <span style={{width: 28, height: 0, borderTop: `${type === 'weak' ? '1px dashed' : '1px solid'} ${color}`, opacity: type === 'weak' ? 0.7 : 1}}/>}
            {key}
          </span>
        ))}
      </div>
      {activeFilter && <div style={{
        position: 'absolute',
        left: overlayProjection.regions[0] ? overlayProjection.regions[0].cx : `${activeFilter.regions[0].xPct}%`,
        top: overlayProjection.regions[0] ? overlayProjection.regions[0].cy - overlayProjection.regions[0].ry - 22 : `${activeFilter.regions[0].yPct - 17}%`,
        transform: 'translate(-50%, -50%)',
        padding: '5px 8px',
        borderRadius: 999,
        border: '1px solid rgba(255,221,110,0.34)',
        background: 'rgba(26,20,3,0.48)',
        color: '#F5D06B',
        fontSize: 11,
        fontWeight: 600,
        pointerEvents: 'none',
        backdropFilter: 'blur(6px)',
        zIndex: 5,
      }}>
        {MONITOR_DOC_GRAPH.filter(activeFilter.test).length} docs in {activeFilter.label}
      </div>}
    </div>
  );
};

const MonitorMissionGraphPanel = ({
  selectedNodeId: controlledNodeId,
  setSelectedNodeId: controlledSetNodeId,
  activeFilterId: controlledFilterId,
  setActiveFilterId: controlledSetFilterId,
  activeFilter: controlledActiveFilter,
  palette: controlledPalette,
} = {}) => {
  const [localNodeId, setLocalNodeId] = useStateMonitor(() => MONITOR_DOC_GRAPH[0]?.id);
  const [localFilterId, setLocalFilterId] = useStateMonitor(null);
  const [selectedLayer, setSelectedLayer] = useStateMonitor('DOCS');

  const selectedNodeId = controlledNodeId ?? localNodeId;
  const setSelectedNodeId = controlledSetNodeId ?? setLocalNodeId;
  const activeFilterId = controlledFilterId !== undefined ? controlledFilterId : localFilterId;
  const setActiveFilterId = controlledSetFilterId ?? setLocalFilterId;

  const MONITOR_PALETTES = typeof window !== 'undefined' && window.MONITOR_GRAPH_DATA?.palettes;
  const palette = controlledPalette ?? (MONITOR_PALETTES?.[0]) ?? MONITOR_GRAPH_PALETTES.contrast;
  const activeFilter = controlledActiveFilter ?? (activeFilterId
    ? MONITOR_GRAPH_FILTERS?.find(f => f.id === activeFilterId) ?? null
    : null);

  const selectedNode = MONITOR_DOC_GRAPH.find(n => n.id === selectedNodeId) || MONITOR_DOC_GRAPH[0];
  const selectedMission = monitorGetMission(selectedNode?.missionId);

  if (!selectedNode) return null;

  // Gate-based metrics derived from node scores
  const LAYERS = [
    {
      id: 'DOCS', label: 'DOCS', color: '#6366f1',
      brief: `${selectedNode.title?.slice(0, 40)} — anchor 정규화 및 sidecar 컴파일 결과`,
      phase: 'features/document → engine/ast',
    },
    {
      id: 'MISSION', label: 'MISSION', color: '#B5489E',
      brief: `${selectedMission?.label || selectedNode.missionId} — sequence edge와 Goal 배포 선언`,
      phase: 'features/mission → ui/mission',
    },
    {
      id: 'GOAL', label: 'GOAL', color: '#10b981',
      brief: `${selectedNode.clusterLabel || 'Goal'} — 실행 상태 정책 및 Workspace 완성도`,
      phase: 'features/goal → GoalWorkspace',
    },
    {
      id: 'WORKFLOW', label: 'WORKFLOW', color: '#f59e0b',
      brief: `${selectedNode.agent || 'agent'} — Agent 행동 품질 및 evidence 생성`,
      phase: 'features/agent-runtime-workflow → engine/prompt',
    },
  ];

  // Gate metrics per layer based on node scores
  const GATE_DATA = {
    DOCS: [
      { gate: 'Correctness', label: 'compile 오류', value: selectedNode.harnessScore < 60 ? 3 : selectedNode.harnessScore < 80 ? 1 : 0, unit: '건', warn: selectedNode.harnessScore < 70 },
      { gate: 'Correctness', label: 'fallback ID 적용', value: Math.max(0, 6 - Math.floor(selectedNode.harnessScore / 16)), unit: '건', warn: selectedNode.harnessScore < 75 },
      { gate: 'Harness Behavior', label: 'anchor 변경 감지', value: selectedNode.reuseScore > 70 ? 2 : 1, unit: '건', warn: false },
      { gate: 'Efficiency', label: 'compile 소요', value: Math.round(80 + (100 - selectedNode.harnessScore) * 2.2), unit: 'ms', warn: selectedNode.harnessScore < 65 },
    ],
    MISSION: [
      { gate: 'Safety', label: 'sequence cycle', value: 0, unit: '건', warn: false },
      { gate: 'Correctness', label: 'hierarchy 오류', value: selectedNode.riskScore > 65 ? 1 : 0, unit: '건', warn: selectedNode.riskScore > 65 },
      { gate: 'Correctness', label: 'inferred edge 비율', value: Math.round(15 + (100 - selectedNode.validationScore) * 0.5), unit: '%', warn: selectedNode.validationScore < 70 },
      { gate: 'Harness Behavior', label: '배포 전 수정 횟수', value: Math.round(2 + (100 - selectedNode.harnessScore) * 0.05), unit: '회', warn: selectedNode.harnessScore < 65 },
    ],
    GOAL: [
      { gate: 'Harness Behavior', label: 'waiting_feedback 진입', value: Math.round(1 + (100 - selectedNode.harnessScore) * 0.03), unit: '회/Goal', warn: selectedNode.harnessScore < 70 },
      { gate: 'Efficiency', label: 'feedback 해결 소요', value: Math.round(20 + (100 - selectedNode.harnessScore) * 0.6), unit: 'min', warn: selectedNode.harnessScore < 60 },
      { gate: 'Correctness', label: 'rejected Goal 비율', value: Math.round(selectedNode.riskScore * 0.12), unit: '%', warn: selectedNode.riskScore > 60 },
      { gate: 'Harness Behavior', label: '조정 없이 완료', value: Math.round(40 + selectedNode.harnessScore * 0.3), unit: '%', warn: false },
    ],
    WORKFLOW: [
      { gate: 'Correctness', label: 'needs_review 비율', value: Math.round(Math.max(0, 20 - selectedNode.harnessScore * 0.18)), unit: '%', warn: selectedNode.harnessScore < 70 },
      { gate: 'Harness Behavior', label: 'step당 재실행', value: parseFloat((1 + (100 - selectedNode.harnessScore) * 0.015).toFixed(1)), unit: '회', warn: selectedNode.harnessScore < 68 },
      { gate: 'Safety', label: 'evidence beforeRef 누락', value: selectedNode.riskScore > 70 ? 2 : 0, unit: '건', warn: selectedNode.riskScore > 70 },
      { gate: 'Safety', label: 'feedback → decision 해결률', value: Math.min(99, Math.round(70 + selectedNode.validationScore * 0.3)), unit: '%', warn: selectedNode.validationScore < 50 },
    ],
  };

  const GATE_COLORS = { Correctness: '#8E97E8', 'Harness Behavior': '#4C8DF6', Efficiency: '#5BA86B', Safety: '#E5687F' };
  const layerMetrics = GATE_DATA[selectedLayer] || [];
  const warnCount = layerMetrics.filter(m => m.warn).length;

  return (
    <div className="card" style={{padding: 18}}>
      {/* Header */}
      <div className="h-stack between" style={{marginBottom: 14, alignItems: 'flex-start', gap: 16}}>
        <div>
          <h3 style={{fontSize: 16, fontWeight: 700, marginBottom: 4}}>미션 하네스 엔지니어링 그래프</h3>
          <div style={{fontSize: 12.5, color: 'var(--fg-muted)'}}>
            워크스페이스 미션을 정점으로 보고, 공유 에이전트/의존성/하네스 재사용 관계를 간선으로 표현합니다.
          </div>
          <div style={{fontSize: 12, color: 'var(--fg-subtle)', marginTop: 4}}>{palette?.desc}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="h-stack gap-2" style={{marginBottom: 12, flexWrap: 'wrap'}}>
        {MONITOR_GRAPH_FILTERS.map(filter => {
          const on = activeFilterId === filter.id;
          return (
            <button key={filter.id} onClick={() => setActiveFilterId(on ? null : filter.id)} style={{
              height: 28, padding: '0 10px', borderRadius: 999,
              border: `1px solid ${on ? 'rgba(243,196,74,0.55)' : 'var(--border)'}`,
              background: on ? 'rgba(243,196,74,0.13)' : 'transparent',
              color: on ? '#E7C96A' : 'var(--fg-muted)',
              fontSize: 12, fontWeight: on ? 700 : 500, fontFamily: 'inherit', cursor: 'pointer',
            }}>
              {filter.label} · {MONITOR_DOC_GRAPH.filter(filter.test).length}
            </button>
          );
        })}
      </div>

      {/* Main layout: graph left + node detail right */}
      <div style={{display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 16, alignItems: 'stretch'}}>
        {/* Left: graph */}
        <div className="v-stack gap-3" style={{minWidth: 0}}>
          <MonitorSigmaDocumentGraph activeFilter={activeFilter} selectedDoc={selectedNode} onSelectDoc={node => setSelectedNodeId(node.id)} palette={palette}/>
          <MonitorFocusBars/>
        </div>

        {/* Right: hierarchical node detail + metrics */}
        <div className="v-stack gap-3" style={{minWidth: 0}}>
          {/* Selected node header */}
          <div style={{padding: '10px 13px', border: '1px solid var(--border)', borderRadius: 9, background: 'var(--bg-elev-2)'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 6}}>
              <div style={{fontSize: 13, fontWeight: 800, lineHeight: 1.3, flex: 1}}>{selectedNode.title}</div>
              <span style={{fontSize: 10.5, fontWeight: 700, color: 'var(--fg-subtle)', flexShrink: 0, marginTop: 2}}>{selectedNode.id}</span>
            </div>
            <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
              <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{selectedNode.missionId}</span>
              <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>harness {selectedNode.harnessScore}%</span>
              <span style={{fontSize: 11, color: selectedNode.riskScore > 60 ? 'var(--warn)' : 'var(--fg-subtle)'}}>risk {selectedNode.riskScore}%</span>
            </div>
          </div>

          {/* Layer tabs */}
          <div style={{border: '1px solid var(--border)', borderRadius: 9, overflow: 'hidden'}}>
            <div style={{display: 'flex', background: 'var(--bg-elev-2)', borderBottom: '1px solid var(--border)'}}>
              {LAYERS.map(layer => {
                const isActive = selectedLayer === layer.id;
                return (
                  <button key={layer.id} onClick={() => setSelectedLayer(layer.id)} style={{
                    flex: 1, padding: '8px 4px', border: 'none',
                    borderBottom: `2px solid ${isActive ? layer.color : 'transparent'}`,
                    background: 'transparent', cursor: 'pointer', fontFamily: 'inherit',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                  }}>
                    <span style={{fontSize: 11.5, fontWeight: isActive ? 800 : 500, color: isActive ? layer.color : 'var(--fg-muted)'}}>{layer.label}</span>
                  </button>
                );
              })}
            </div>
            {/* Layer brief */}
            {(() => {
              const layer = LAYERS.find(l => l.id === selectedLayer);
              return (
                <div style={{padding: '10px 13px', background: 'var(--bg-elev-1)'}}>
                  <div style={{fontSize: 10, fontWeight: 700, color: layer.color, letterSpacing: '0.05em', marginBottom: 4}}>{layer.phase}</div>
                  <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55}}>{layer.brief}</div>
                </div>
              );
            })()}
          </div>

          {/* Gate-based metrics table */}
          <div style={{border: '1px solid var(--border)', borderRadius: 9, overflow: 'hidden'}}>
            <div style={{padding: '8px 13px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <span style={{fontSize: 12, fontWeight: 700}}>품질 게이트</span>
              {warnCount > 0 && <span style={{fontSize: 11, color: 'var(--warn)', fontWeight: 700}}>{warnCount}개 개선 필요</span>}
            </div>
            <table style={{width: '100%', borderCollapse: 'collapse'}}>
              <thead>
                <tr style={{borderBottom: '1px solid var(--border)', background: 'var(--bg-inset)'}}>
                  {['게이트', '지표', '값', ''].map((h, i) => (
                    <th key={i} style={{padding: '6px 10px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: 'var(--fg-subtle)', whiteSpace: 'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {layerMetrics.map((metric, i) => (
                  <tr key={i} style={{borderBottom: i < layerMetrics.length-1 ? '1px solid var(--border)' : 'none', background: metric.warn ? `${GATE_COLORS[metric.gate]}08` : 'var(--bg-elev-1)'}}>
                    <td style={{padding: '7px 10px'}}>
                      <span style={{display: 'inline-flex', alignItems: 'center', height: 16, padding: '0 6px', borderRadius: 3, background: `${GATE_COLORS[metric.gate]}18`, fontSize: 9.5, fontWeight: 700, color: GATE_COLORS[metric.gate], whiteSpace: 'nowrap'}}>{metric.gate}</span>
                    </td>
                    <td style={{padding: '7px 10px', fontSize: 12, color: 'var(--fg)'}}>{metric.label}</td>
                    <td style={{padding: '7px 10px', whiteSpace: 'nowrap'}}>
                      <span style={{fontSize: 13, fontWeight: 800, color: metric.warn ? 'var(--warn)' : 'var(--fg)'}}>{metric.value}</span>
                      <span style={{fontSize: 10.5, color: 'var(--fg-subtle)', marginLeft: 3}}>{metric.unit}</span>
                    </td>
                    <td style={{padding: '7px 10px'}}>
                      {metric.warn && <span style={{fontSize: 10.5, color: 'var(--warn)', fontWeight: 700}}>개선 필요</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
const Monitor = () => {
  const totalSpawn = Object.values(MONITOR_AGENT_WORK).reduce((sum, items) => sum + items.length, 0);

  return (
    <div
      className="v-stack gap-6"
      style={{
        height: '100%',
        minHeight: 0,
        overflowY: 'auto',
        padding: 'var(--workspace-pad)',
        boxSizing: 'border-box',
      }}
    >
      <div className="h-stack between" style={{alignItems: 'flex-start', gap: 16}}>
        <div>
          <h2 style={{fontSize: 22, fontWeight: 700, marginBottom: 4}}>에이전트 모니터</h2>
          <div style={{color: 'var(--fg-muted)', fontSize: 13.5}}>
            현재 미션 · 결제 모듈 PRD · 활성 에이전트 {MONITOR_AGENT_STATE.length}개 · spawn {totalSpawn}개
          </div>
        </div>
      </div>

      <MonitorAgentScopeTelemetry/>

      <MonitorMissionGraphPanel/>
    </div>
  );
};

Object.assign(window, { Monitor, MONITOR_AGENT_STATE, MONITOR_AGENT_WORK });
