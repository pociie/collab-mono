import type { IconName } from '@/features/display/ui/Icon';
import type { WorkflowAIToolPolicy } from '@collab/app-admin';

export type PresetTier = 'team' | 'harness' | 'personal';

// ── Work Areas ────────────────────────────────────────────────────────────────

export const SCOPE_META: Record<string, { label: string; color: string }> = {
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

export interface WorkArea {
  id: string;
  label: string;
  desc: string;
  isDefault: boolean;
  isCustom?: boolean;
}

export const BUILT_IN_WORK_AREAS: WorkArea[] = [
  { id: 'plan', label: '기획 · Plan', desc: '제품 방향성 및 요구사항 정의', isDefault: true },
  { id: 'design', label: '설계 · Design', desc: '시스템 아키텍처 및 UX 설계', isDefault: true },
  { id: 'front', label: 'Frontend', desc: 'UI 컴포넌트 및 인터페이스', isDefault: true },
  { id: 'back', label: 'Backend', desc: 'API 서버 및 비즈니스 로직', isDefault: true },
  { id: 'data', label: 'Data · AI', desc: '데이터 파이프라인 및 ML', isDefault: false },
  { id: 'devops', label: 'DevOps · Infra', desc: 'CI/CD 및 인프라 관리', isDefault: false },
  { id: 'review', label: '코드 리뷰', desc: '품질 검사 및 피드백', isDefault: false },
  { id: 'doc', label: '문서화', desc: '기술 문서 및 스펙 작성', isDefault: false },
];

// ── Agents ────────────────────────────────────────────────────────────────────

export type SkillFileFormat = 'json' | 'yaml' | 'ts';

export interface AgentSkillMeta {
  name: string;
  description: string;
  allowedTools?: string[];
}

export interface AgentSkill {
  id: string; // slug, derived from file name
  fileName: string;
  format: SkillFileFormat;
  version: string;
  enabled: boolean;
  raw: string; // original uploaded file content
  parsed?: AgentSkillMeta; // extracted SKILL.md-style frontmatter
  error?: string; // parse failure reason, if any
}

export type McpTransport = 'stdio' | 'http' | 'sse';

export interface AgentMcpConfig {
  name: string;
  transport: McpTransport;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
  tools?: string[]; // populated by a successful connection test
  raw: string; // JSON source of truth shown in the editor
}

export interface Agent {
  id: string;
  name: string;
  color: string;
  icon: IconName;
  role: string;
  scope: string[];
  instructions: string;
  skills: AgentSkill[];
  mcps: AgentMcpConfig[];
  script: string;
  enabled: boolean;
}

function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'item'
  );
}

export function makeSkillFromMeta(
  name: string,
  description = `${name} 스킬`,
  allowedTools?: string[],
): AgentSkill {
  const id = slugify(name);
  const meta: AgentSkillMeta = { name, description, allowedTools };
  return {
    id,
    fileName: `${id}.skill.json`,
    format: 'json',
    version: '1.0.0',
    enabled: true,
    raw: JSON.stringify(meta, null, 2),
    parsed: meta,
  };
}

export function makeMcpFromName(name: string): AgentMcpConfig {
  const command = 'npx';
  const args = ['-y', `@modelcontextprotocol/server-${slugify(name)}`];
  return {
    name,
    transport: 'stdio',
    command,
    args,
    env: {},
    raw: JSON.stringify({ name, transport: 'stdio', command, args, env: {} }, null, 2),
  };
}

export const INITIAL_TEAM_AGENTS: Agent[] = [
  {
    id: 'spec',
    name: 'Spec Agent',
    color: '#6366f1',
    icon: 'file',
    role: '요구사항 분석 · PRD 작성',
    scope: ['plan', 'doc'],
    instructions:
      '사용자 스토리는 반드시 Given/When/Then 형식을 따릅니다.\nPRD 작성 시 팀 유비쿼터스 언어 파일을 참조하고, 도메인 용어를 일관되게 사용하세요.\n비기능 요구사항(성능, 보안)은 별도 섹션으로 분리합니다.',
    skills: [
      makeSkillFromMeta(
        'prd-template',
        'PRD 작성 시 표준 9-section 구조와 Given/When/Then 사용자 스토리 형식을 적용할 때 사용합니다.',
        ['Read', 'Write'],
      ),
      makeSkillFromMeta(
        'user-story',
        '요구사항을 Given/When/Then 형식의 사용자 스토리로 변환할 때 사용합니다.',
        ['Write'],
      ),
      makeSkillFromMeta(
        'gap-analysis',
        '기존 스펙과 신규 요구사항의 차이를 분석할 때 사용합니다.',
        ['Read', 'Grep'],
      ),
    ],
    mcps: [makeMcpFromName('Notion API'), makeMcpFromName('Linear')],
    script:
      '// Spec Agent 초기화\nawait loadDomainKnowledge("ubiquitous-language.md");\nawait loadTemplate("prd-template-v2");',
    enabled: true,
  },
  {
    id: 'arch',
    name: 'Architect Agent',
    color: '#0ea5e9',
    icon: 'branch',
    role: '시스템 설계 · 기술 의사결정',
    scope: ['design', 'review', 'plan'],
    instructions:
      'ADR(Architecture Decision Record)을 모든 주요 기술 결정 시 작성합니다.\n기존 시스템 컨텍스트를 반드시 확인한 후 설계를 시작하세요.\nC4 모델 다이어그램 형식을 사용합니다.',
    skills: [
      makeSkillFromMeta(
        'diagram-gen',
        'C4 모델 기반 시스템 다이어그램을 Mermaid로 생성할 때 사용합니다.',
        ['Read', 'Write'],
      ),
      makeSkillFromMeta('adr-template', '아키텍처 결정을 ADR 형식으로 문서화할 때 사용합니다.', [
        'Write',
      ]),
      makeSkillFromMeta(
        'complexity-check',
        '설계 변경의 복잡도와 영향 범위를 점검할 때 사용합니다.',
        ['Read', 'Grep'],
      ),
    ],
    mcps: [makeMcpFromName('Mermaid'), makeMcpFromName('GitHub')],
    script: '// Architect Agent 초기화\nawait loadArchitectureContext();\nsetDiagramFormat("C4");',
    enabled: true,
  },
  {
    id: 'code',
    name: 'Code Agent',
    color: '#10b981',
    icon: 'code',
    role: '기능 구현 · 코드 작성',
    scope: ['front', 'back'],
    instructions:
      'TypeScript strict 모드를 기본으로 합니다.\n함수는 40줄을 넘지 않도록 하며, 테스트 코드를 반드시 함께 작성합니다.\nPR 생성 시 변경사항 요약과 테스트 결과를 포함하세요.',
    skills: [
      makeSkillFromMeta(
        'code-review',
        '변경된 코드를 정확성·성능·보안·가독성 순으로 점검할 때 사용합니다.',
        ['Read', 'Grep'],
      ),
      makeSkillFromMeta(
        'test-gen',
        '변경된 함수/모듈에 대해 vitest 기반 단위 테스트 초안을 생성할 때 사용합니다.',
        ['Read', 'Write', 'Bash'],
      ),
      makeSkillFromMeta('lint-fix', 'lint 오류를 자동으로 수정할 때 사용합니다.', [
        'Read',
        'Write',
        'Bash',
      ]),
    ],
    mcps: [makeMcpFromName('GitHub'), makeMcpFromName('Filesystem')],
    script: '// Code Agent 초기화\nawait loadCodingStandards();\nsetTestFramework("vitest");',
    enabled: true,
  },
  {
    id: 'review-agent',
    name: 'Review Agent',
    color: '#f59e0b',
    icon: 'check',
    role: '코드 리뷰 · 품질 검사',
    scope: ['review'],
    instructions:
      '리뷰는 정확성 → 성능 → 보안 → 가독성 순으로 우선순위를 둡니다.\n치명적 이슈는 blocking으로, 스타일 이슈는 suggestion으로 분류합니다.\nSOLID 원칙 위반 여부를 반드시 체크합니다.',
    skills: [
      makeSkillFromMeta(
        'code-review',
        '변경된 코드를 정확성·성능·보안·가독성 순으로 점검할 때 사용합니다.',
        ['Read', 'Grep'],
      ),
      makeSkillFromMeta('security-scan', '보안 취약점 패턴을 점검할 때 사용합니다.', [
        'Read',
        'Grep',
      ]),
      makeSkillFromMeta('perf-check', '성능 회귀 가능성이 있는 변경을 점검할 때 사용합니다.', [
        'Read',
      ]),
    ],
    mcps: [makeMcpFromName('GitHub')],
    script:
      '// Review Agent 초기화\nawait loadReviewChecklist();\nsetSeverity(["blocking", "suggestion", "nit"]);',
    enabled: true,
  },
];

export const INITIAL_PERSONAL_AGENTS: Agent[] = [
  {
    id: 'my-code',
    name: '개인 Code Agent',
    color: '#10b981',
    icon: 'code',
    role: '내 코드 작업 보조',
    scope: ['front', 'back'],
    instructions:
      '로컬 환경(Node 20, pnpm)을 우선으로 합니다.\n커밋 메시지는 Conventional Commits 형식을 따릅니다.\n팀 Code Agent의 지침을 기본으로 상속하되, 로컬 환경 설정을 오버라이드합니다.',
    skills: [
      makeSkillFromMeta(
        'code-review',
        '변경된 코드를 정확성·성능·보안·가독성 순으로 점검할 때 사용합니다.',
        ['Read', 'Grep'],
      ),
      makeSkillFromMeta(
        'test-gen',
        '변경된 함수/모듈에 대해 vitest 기반 단위 테스트 초안을 생성할 때 사용합니다.',
        ['Read', 'Write', 'Bash'],
      ),
    ],
    mcps: [makeMcpFromName('Filesystem'), makeMcpFromName('Terminal')],
    script: '// 개인 Code Agent\nawait loadPersonalConfig(".claude/config.json");',
    enabled: true,
  },
];

// ── Harness Flows ─────────────────────────────────────────────────────────────

export interface HarnessFlowLimits {
  triggerLimit: string;
  contextLimit: string;
  maxSessionWait: string;
  maxCoordination: string;
}

export type LowConfidenceAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export interface HarnessConfidencePolicy {
  threshold: number;
  spawnBudgetHint: number;
  lowConfidenceAction: LowConfidenceAction;
}

export const FLOW_LIMIT_DEFAULTS: HarnessFlowLimits = {
  triggerLimit: '승인된 이벤트만',
  contextLimit: '최근 산출물 + 핵심 결정만',
  maxSessionWait: '4시간',
  maxCoordination: '3회',
};

export const FLOW_LIMIT_OPTIONS: Record<keyof HarnessFlowLimits, string[]> = {
  triggerLimit: [
    '승인된 이벤트만',
    '사용자 승인 후',
    '상위 에이전트 완료 후',
    '블로킹 이슈 발생 시',
    '항상 허용',
  ],
  contextLimit: [
    '최근 산출물 + 핵심 결정만',
    '8k tokens',
    '16k tokens',
    '32k tokens',
    '전체 미션 컨텍스트',
  ],
  maxSessionWait: ['30분', '1시간', '4시간', '24시간', '없음'],
  maxCoordination: ['1회', '2회', '3회', '5회', '제한 없음'],
};

export const FLOW_CONFIDENCE_DEFAULTS: HarnessConfidencePolicy = {
  threshold: 0.72,
  spawnBudgetHint: 3,
  lowConfidenceAction: 'add_review_agent',
};

export const FLOW_CONFIDENCE_THRESHOLD_OPTIONS = [
  { label: '55% · 단순 응답', value: 0.55 },
  { label: '60% · 문서 초안', value: 0.6 },
  { label: '65% · UI/디자인', value: 0.65 },
  { label: '72% · 협업 기본', value: 0.72 },
  { label: '75% · 코드 수정', value: 0.75 },
  { label: '80% · 저장소/스키마', value: 0.8 },
  { label: '85% · 보안/권한', value: 0.85 },
] as const;

export const FLOW_CONFIDENCE_ACTION_OPTIONS: Array<{ label: string; value: LowConfidenceAction }> =
  [
    { label: '추가 컨텍스트 요청', value: 'request_context' },
    { label: 'Review Agent 추가', value: 'add_review_agent' },
    { label: '사용자 승인 요청', value: 'request_approval' },
    { label: '실행 중단', value: 'stop' },
  ];

export interface HarnessFlow {
  id: string;
  from: string;
  fromIcon: IconName;
  fromColor: string;
  to: string;
  toIcon: IconName;
  toColor: string;
  trigger: string;
  handoff: string;
  reviewGate: string;
  conflictRule: string;
  autoShare: boolean;
  limits: HarnessFlowLimits;
  confidence: HarnessConfidencePolicy;
  workflow: string;
  markdown: string;
  enabled: boolean;
  // Orchestrator가 런타임에 동적으로 생성하는 sub-agent의 기본 협업 흐름
  isDynamic?: boolean;
}

function makeWorkflow(flow: Omit<HarnessFlow, 'workflow' | 'markdown'>): string {
  const { limits } = flow;
  const name = flow.id.replace(/[^a-z0-9-]/gi, '_');
  return `workflow "${name}" {\n  from "${flow.from}"\n  to "${flow.to}"\n  limits {\n    trigger_limit "${limits.triggerLimit}"\n    context_limit "${limits.contextLimit}"\n    max_session_wait "${limits.maxSessionWait}"\n    max_coordination "${limits.maxCoordination}"\n  }\n  auto_share ${flow.autoShare ? 'true' : 'false'}\n}`;
}

function makeMarkdown(flow: Omit<HarnessFlow, 'workflow' | 'markdown'>): string {
  const { limits, confidence } = flow;
  return `# ${flow.from} -> ${flow.to}\n\n## Limits\n- 트리거 제한: ${limits.triggerLimit}\n- 컨텍스트 제한: ${limits.contextLimit}\n- 세션 대기 시간 제한: ${limits.maxSessionWait}\n- 최대 조정 제한: ${limits.maxCoordination}\n\n## Confidence Policy\n- threshold: ${Math.round(confidence.threshold * 100)}%\n- spawn budget: ${confidence.spawnBudgetHint}\n- low confidence action: ${confidence.lowConfidenceAction}\n\n## Auto Share\n${flow.autoShare ? 'enabled' : 'manual'}`;
}

function initFlow(raw: Omit<HarnessFlow, 'workflow' | 'markdown'>): HarnessFlow {
  const flow = { ...raw, confidence: raw.confidence ?? { ...FLOW_CONFIDENCE_DEFAULTS } };
  return { ...flow, workflow: makeWorkflow(flow), markdown: makeMarkdown(flow) };
}

export function regenerateFlowArtifacts(flow: HarnessFlow): HarnessFlow {
  return { ...flow, workflow: makeWorkflow(flow), markdown: makeMarkdown(flow) };
}

export const INITIAL_HARNESS_FLOWS: HarnessFlow[] = [
  initFlow({
    id: 'orchestrator-dynamic',
    from: 'Orchestrator',
    fromIcon: 'activity',
    fromColor: '#8b5cf6',
    to: 'Dynamic Agent',
    toIcon: 'branch',
    toColor: '#8b5cf6',
    trigger: '사용자 요청 분류 시',
    handoff: '요청 + 컨텍스트 + 권한 정책',
    reviewGate: '워크스페이스 수정 전 승인',
    conflictRule: '사용자 승인 우선',
    autoShare: false,
    limits: { ...FLOW_LIMIT_DEFAULTS },
    confidence: { threshold: 0.72, spawnBudgetHint: 3, lowConfidenceAction: 'add_review_agent' },
    enabled: true,
    isDynamic: true,
  }),
  initFlow({
    id: 'spec-code',
    from: 'Spec Agent',
    fromIcon: 'file',
    fromColor: '#6366f1',
    to: 'Code Agent',
    toIcon: 'code',
    toColor: '#10b981',
    trigger: 'PRD 섹션 승인 시',
    handoff: '요구사항 + API 계약 + 보류 결정',
    reviewGate: '코드 생성 전 확인',
    conflictRule: '스펙 우선',
    autoShare: true,
    limits: { ...FLOW_LIMIT_DEFAULTS },
    confidence: { threshold: 0.75, spawnBudgetHint: 3, lowConfidenceAction: 'add_review_agent' },
    enabled: true,
  }),
  initFlow({
    id: 'code-review',
    from: 'Code Agent',
    fromIcon: 'code',
    fromColor: '#10b981',
    to: 'Review Agent',
    toIcon: 'check',
    toColor: '#f59e0b',
    trigger: 'diff 생성 시',
    handoff: '변경 요약 + 테스트 결과 + 위험 항목',
    reviewGate: 'PR 생성 전 필수',
    conflictRule: '리뷰 blocking 우선',
    autoShare: false,
    limits: { ...FLOW_LIMIT_DEFAULTS },
    confidence: { threshold: 0.8, spawnBudgetHint: 2, lowConfidenceAction: 'request_approval' },
    enabled: true,
  }),
];

// ── Harness Settings ──────────────────────────────────────────────────────────

export interface HarnessSectionRow {
  name: string;
  desc: string;
  kind: 'select' | 'toggle';
  value: string | boolean;
  options?: string[];
}

export interface HarnessSection {
  id: string;
  title: string;
  icon: IconName;
  rows: HarnessSectionRow[];
}

export const HARNESS_SECTIONS: HarnessSection[] = [
  {
    id: 'code',
    title: '실행 환경',
    icon: 'code',
    rows: [
      {
        name: '언어 / 런타임',
        desc: '에이전트가 코드/테스트를 생성할 때 기본으로 사용하는 실행 환경',
        kind: 'select',
        value: 'TypeScript 5.x · Node 20',
        options: [
          'TypeScript 5.x · Node 20',
          'TypeScript 4.x · Node 18',
          'JavaScript · Node 20',
          'Python 3.12',
        ],
      },
      {
        name: 'Formatter',
        desc: '하네스가 코드 산출물 정리 시 formatter를 자동 적용',
        kind: 'toggle',
        value: true,
      },
      { name: 'Semicolons', desc: '코드 산출물의 세미콜론 사용 정책', kind: 'toggle', value: true },
      {
        name: 'Import 순서',
        desc: '에이전트가 공유하는 import 정렬 규칙',
        kind: 'select',
        value: 'external → internal → relative',
        options: ['external → internal → relative', 'alphabetical', 'group by directory'],
      },
    ],
  },
  {
    id: 'doc',
    title: '산출물 형식',
    icon: 'file',
    rows: [
      {
        name: 'PRD 템플릿',
        desc: 'Spec Agent에서 Report/Output으로 넘길 때 유지할 문서 구조',
        kind: 'select',
        value: 'Notion 표준 · 9 sections',
        options: ['Notion 표준 · 9 sections', 'Lean PRD · 4 sections', '자유 형식'],
      },
      {
        name: 'API 스펙 형식',
        desc: 'Code/Review Agent가 참조하는 엔드포인트 문서화 방식',
        kind: 'select',
        value: 'OpenAPI 3.1',
        options: ['OpenAPI 3.1', 'GraphQL SDL', 'Markdown table'],
      },
      {
        name: '한/영 혼용 허용',
        desc: '팀 간 공유본에서 한영 혼용을 허용할지 여부',
        kind: 'toggle',
        value: true,
      },
    ],
  },
  {
    id: 'judge',
    title: 'AI 판단 게이트',
    icon: 'activity',
    rows: [
      {
        name: '결정 자동화',
        desc: '확신도 높은 에이전트 판단은 사람 확인 없이 다음 단계로 전달',
        kind: 'select',
        value: '확신도 ≥ 85%',
        options: ['항상 묻기', '확신도 ≥ 70%', '확신도 ≥ 85%', '확신도 ≥ 95%'],
      },
      {
        name: '결정 만료 시간',
        desc: '사람 응답이 없을 때 하네스가 기본 옵션을 적용하기까지 기다리는 시간',
        kind: 'select',
        value: '4시간',
        options: ['1시간', '4시간', '24시간', '없음'],
      },
    ],
  },
];

export type HarnessSettings = Record<string, string | boolean>;

export function initHarnessSettings(): HarnessSettings {
  const s: HarnessSettings = {};
  HARNESS_SECTIONS.forEach(sec =>
    sec.rows.forEach(r => {
      s[`${sec.id}.${r.name}`] = r.value;
    }),
  );
  return s;
}

// ── Harness Metrics ───────────────────────────────────────────────────────────

export interface HarnessMetric {
  id: string;
  gate: string;
  mod: string;
  label: string;
  warn: string;
  enabled: boolean;
}

export const HARNESS_GATE_COLORS: Record<string, string> = {
  Correctness: '#8E97E8',
  'Harness Behavior': '#4C8DF6',
  Efficiency: '#5BA86B',
  Safety: '#E5687F',
};

export const HARNESS_MOD_COLORS: Record<string, string> = {
  DOCS: '#6366f1',
  MISSION: '#B5489E',
  GOAL: '#10b981',
  WORKFLOW: '#f59e0b',
};

export const INITIAL_HARNESS_METRICS: HarnessMetric[] = [
  {
    id: 'c1',
    gate: 'Correctness',
    mod: 'DOCS',
    label: 'compile 오류 수',
    warn: '≥ 1건',
    enabled: true,
  },
  {
    id: 'c2',
    gate: 'Correctness',
    mod: 'DOCS',
    label: 'fallback ID 적용',
    warn: '≥ 3건',
    enabled: true,
  },
  {
    id: 'c4',
    gate: 'Correctness',
    mod: 'MISSION',
    label: 'hierarchy 오류',
    warn: '≥ 1건',
    enabled: true,
  },
  {
    id: 'c5',
    gate: 'Correctness',
    mod: 'MISSION',
    label: 'inferred edge 비율',
    warn: '≥ 30%',
    enabled: true,
  },
  {
    id: 'c8',
    gate: 'Correctness',
    mod: 'WORKFLOW',
    label: 'needs_review 비율',
    warn: '≥ 10%',
    enabled: true,
  },
  {
    id: 'c9',
    gate: 'Correctness',
    mod: 'WORKFLOW',
    label: 'consensus dissent 수',
    warn: '≥ 1건',
    enabled: true,
  },
  {
    id: 'h1',
    gate: 'Harness Behavior',
    mod: 'DOCS',
    label: 'anchor contentHash 변경',
    warn: '≥ 1건',
    enabled: true,
  },
  {
    id: 'h6',
    gate: 'Harness Behavior',
    mod: 'WORKFLOW',
    label: 'low confidence 비율',
    warn: '≥ 30%',
    enabled: true,
  },
  {
    id: 'h3',
    gate: 'Harness Behavior',
    mod: 'MISSION',
    label: '배포 전 Goal 수정 횟수',
    warn: '≥ 5회',
    enabled: true,
  },
  {
    id: 'h4',
    gate: 'Harness Behavior',
    mod: 'GOAL',
    label: 'waiting_feedback 진입 횟수',
    warn: '≥ 2회',
    enabled: true,
  },
  {
    id: 'h5',
    gate: 'Harness Behavior',
    mod: 'GOAL',
    label: '조정 없이 완료된 Goal 비율',
    warn: '< 50%',
    enabled: true,
  },
  {
    id: 'e1',
    gate: 'Efficiency',
    mod: 'DOCS',
    label: 'compile 소요 시간',
    warn: '≥ 300ms',
    enabled: true,
  },
  {
    id: 'e3',
    gate: 'Efficiency',
    mod: 'GOAL',
    label: 'feedback 해결 소요 시간',
    warn: '≥ 60min',
    enabled: true,
  },
  {
    id: 'e4',
    gate: 'Efficiency',
    mod: 'WORKFLOW',
    label: 'confidence 회복률',
    warn: '< 50%',
    enabled: true,
  },
  {
    id: 's1',
    gate: 'Safety',
    mod: 'MISSION',
    label: 'sequence cycle 발생',
    warn: '즉시 경고',
    enabled: true,
  },
  {
    id: 's2',
    gate: 'Safety',
    mod: 'WORKFLOW',
    label: 'evidence beforeRef 누락',
    warn: '≥ 1건',
    enabled: true,
  },
  {
    id: 's3',
    gate: 'Safety',
    mod: 'WORKFLOW',
    label: 'feedback → decision 해결률',
    warn: '< 85%',
    enabled: true,
  },
  {
    id: 's4',
    gate: 'Safety',
    mod: 'WORKFLOW',
    label: 'consensus 승인 필요 비율',
    warn: '≥ 20%',
    enabled: true,
  },
];

// ── Model Auth ────────────────────────────────────────────────────────────────

export interface ModelAuth {
  value: string;
  verified: boolean;
  selectedModel: string;
  connectionRef?: string;
  credentialStatus?:
    | 'ready'
    | 'not_authenticated'
    | 'missing'
    | 'invalid'
    | 'unavailable'
    | 'unknown'
    | 'migration_required';
  capabilities?: Array<
    'text.generate' | 'code.generate' | 'image.generate' | 'image.edit' | 'image.evaluate'
  >;
  availableModels?: string[];
  modelCatalogRevision?: string;
  toolPolicy?: WorkflowAIToolPolicy;
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  checkedAt?: string;
}

export type ModelAuthMap = Record<string, ModelAuth>;

export const INITIAL_MODEL_AUTH: ModelAuthMap = {
  claude: {
    value: '',
    verified: false,
    selectedModel: 'claude-sonnet-4-6',
    connectionMethod: 'cli',
    toolPolicy: {
      executionProfile: 'loosePersonal',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'allowed',
      workspaceEdit: 'allowed',
      providerNativeTools: 'allowed',
    },
  },
  codex: {
    value: '',
    verified: false,
    selectedModel: 'codex-mini-latest',
    connectionMethod: 'cli',
    toolPolicy: {
      executionProfile: 'loosePersonal',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'allowed',
      workspaceEdit: 'allowed',
      providerNativeTools: 'allowed',
    },
  },
  ollama: {
    value: '',
    verified: false,
    selectedModel: 'llama3.3',
    connectionMethod: 'cloudSignin',
    toolPolicy: {
      executionProfile: 'loosePersonal',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'allowed',
      workspaceEdit: 'allowed',
      providerNativeTools: 'allowed',
    },
  },
};

// ── Document Manifest (Obsidian vault structure) ───────────────────────────────
//
// Each document lives in a directory:
//   collab/documents/{kind}/{slug}/
//     index.md        ← document content (Obsidian/markdown)
//     manifest.yaml   ← metadata (this interface)
//     assets/         ← images, attachments
//     fragments/      ← sub-sections, referenced fragments

export interface DocumentManifest {
  type: string; // DocumentKind — matches parent folder name
  title: string;
  team?: string;
  status: 'draft' | 'active' | 'archived';
  created: string; // ISO date string
  tags?: string[];
}
