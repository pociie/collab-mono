/* global React, Icon, Button, Badge, Avatar, AgentAvatar, TONE_COL */
const { useEffect: useEffectPR, useState: useStatePR } = React;

const PRESET_TIERS = [
  { id: 'team',     label: '팀 프리셋',      desc: '작업 범주, 에이전트 역할 및 공유 도메인 지식' },
  { id: 'harness',  label: '하네스 설정',    desc: '에이전트 협업 흐름 · 커뮤니케이션 · 실행 게이트' },
  { id: 'personal', label: '개인 프리셋',    desc: '내 역할 · 담당 범위 · 모델 라이선스 · 에이전트 설정' },
];

// ── Shared work areas ─────────────────────────────────────────────────────────
const BUILT_IN_WORK_AREAS = [
  { id: 'plan',   label: '기획 · Plan',    desc: '제품 방향성 및 요구사항 정의',  isDefault: true  },
  { id: 'design', label: '설계 · Design',  desc: '시스템 아키텍처 및 UX 설계',   isDefault: true  },
  { id: 'front',  label: 'Frontend',       desc: 'UI 컴포넌트 및 인터페이스',     isDefault: true  },
  { id: 'back',   label: 'Backend',        desc: 'API 서버 및 비즈니스 로직',    isDefault: true  },
  { id: 'data',   label: 'Data · AI',      desc: '데이터 파이프라인 및 ML',       isDefault: false },
  { id: 'devops', label: 'DevOps · Infra', desc: 'CI/CD 및 인프라 관리',         isDefault: false },
  { id: 'review', label: '코드 리뷰',      desc: '품질 검사 및 피드백',           isDefault: false },
  { id: 'doc',    label: '문서화',         desc: '기술 문서 및 스펙 작성',        isDefault: false },
];

const SCOPE_META = {
  plan:     { label: '기획',     color: '#6366f1' },
  spec:     { label: '스펙',     color: '#8b5cf6' },
  doc:      { label: '문서',     color: '#64748b' },
  design:   { label: '설계',     color: '#0ea5e9' },
  review:   { label: '리뷰',     color: '#f59e0b' },
  front:    { label: 'Frontend', color: '#06b6d4' },
  back:     { label: 'Backend',  color: '#10b981' },
  test:     { label: '테스트',   color: '#84cc16' },
  refactor: { label: '리팩',     color: '#f97316' },
  data:     { label: 'Data·AI',  color: '#a855f7' },
  devops:   { label: 'DevOps',   color: '#f43f5e' },
};

// ── Agent initial data ────────────────────────────────────────────────────────
const TEAM_AGENTS_INIT = [
  {
    id: 'spec', name: 'Spec Agent', color: '#6366f1', icon: 'file',
    role: '요구사항 분석 · PRD 작성',
    scope: ['plan', 'doc'],
    instructions: '사용자 스토리는 반드시 Given/When/Then 형식을 따릅니다.\nPRD 작성 시 팀 유비쿼터스 언어 파일을 참조하고, 도메인 용어를 일관되게 사용하세요.\n비기능 요구사항(성능, 보안)은 별도 섹션으로 분리합니다.',
    skills: ['prd-template', 'user-story', 'gap-analysis'],
    mcps: ['Notion API', 'Linear'],
    script: '// Spec Agent 초기화\nawait loadDomainKnowledge("ubiquitous-language.md");\nawait loadTemplate("prd-template-v2");',
  },
  {
    id: 'arch', name: 'Architect Agent', color: '#0ea5e9', icon: 'branch',
    role: '시스템 설계 · 기술 의사결정',
    scope: ['design', 'review', 'plan'],
    instructions: 'ADR(Architecture Decision Record)을 모든 주요 기술 결정 시 작성합니다.\n기존 시스템 컨텍스트를 반드시 확인한 후 설계를 시작하세요.\nC4 모델 다이어그램 형식을 사용합니다.',
    skills: ['diagram-gen', 'adr-template', 'complexity-check'],
    mcps: ['Mermaid', 'GitHub'],
    script: '// Architect Agent 초기화\nawait loadArchitectureContext();\nsetDiagramFormat("C4");',
  },
  {
    id: 'code', name: 'Code Agent', color: '#10b981', icon: 'code',
    role: '기능 구현 · 코드 작성',
    scope: ['front', 'back'],
    instructions: 'TypeScript strict 모드를 기본으로 합니다.\n함수는 40줄을 넘지 않도록 하며, 테스트 코드를 반드시 함께 작성합니다.\nPR 생성 시 변경사항 요약과 테스트 결과를 포함하세요.',
    skills: ['code-review', 'test-gen', 'lint-fix'],
    mcps: ['GitHub', 'Filesystem'],
    script: '// Code Agent 초기화\nawait loadCodingStandards();\nsetTestFramework("vitest");',
  },
  {
    id: 'review', name: 'Review Agent', color: '#f59e0b', icon: 'check',
    role: '코드 리뷰 · 품질 검사',
    scope: ['review'],
    instructions: '리뷰는 정확성 → 성능 → 보안 → 가독성 순으로 우선순위를 둡니다.\n치명적 이슈는 blocking으로, 스타일 이슈는 suggestion으로 분류합니다.\nSOLID 원칙 위반 여부를 반드시 체크합니다.',
    skills: ['code-review', 'security-scan', 'perf-check'],
    mcps: ['GitHub', 'SonarQube'],
    script: '// Review Agent 초기화\nawait loadReviewChecklist();\nsetSeverity(["blocking", "suggestion", "nit"]);',
  },
];

const PERSONAL_AGENTS_INIT = [
  {
    id: 'my-code', name: '개인 Code Agent', color: '#10b981', icon: 'code',
    role: '내 코드 작업 보조',
    scope: ['front', 'back'],
    instructions: '로컬 환경(Node 20, pnpm)을 우선으로 합니다.\n커밋 메시지는 Conventional Commits 형식을 따릅니다.\n팀 Code Agent의 지침을 기본으로 상속하되, 로컬 환경 설정을 오버라이드합니다.',
    skills: ['code-review', 'test-gen'],
    mcps: ['Filesystem', 'Terminal'],
    script: '// 개인 Code Agent\nawait loadPersonalConfig(".claude/config.json");',
  },
];

const DOMAIN_FILES_INIT = [
  { id: 1, name: 'ubiquitous-language.md', source: 'Notion',      updated: '2일 전',  icon: 'file'   },
  { id: 2, name: 'domain-model.mermaid',   source: 'GitHub',      updated: '5일 전',  icon: 'branch' },
  { id: 3, name: 'api-glossary.yaml',      source: '직접 업로드', updated: '12일 전', icon: 'code'   },
];

const TEAM_REPOSITORIES_INIT = [
  {
    id: 'notion',
    kind: 'Notion',
    icon: 'file',
    title: 'Notion 문서 저장소',
    desc: '미션 문서, PRD, 회의록, Output 리포트를 문서형 데이터베이스에 저장합니다.',
    connected: true,
    target: 'Pebble v2 / Product Docs',
    pathLabel: '기본 데이터베이스',
    path: 'PRDs · Mission Reports · Decisions',
    sync: '양방향 동기화',
  },
  {
    id: 'github',
    kind: 'GitHub',
    icon: 'branch',
    title: 'GitHub 저장소',
    desc: '코드 산출물, ADR, API 스펙, 마크다운 보고서를 저장하고 PR로 공유합니다.',
    connected: true,
    target: 'pebble-app/spec',
    pathLabel: '기본 브랜치 / 경로',
    path: 'main · docs/payments',
    sync: 'PR 생성',
  },
  {
    id: 'archive',
    kind: 'Archive',
    icon: 'folder',
    title: '팀 아카이브',
    desc: '완료된 미션 산출물을 읽기 전용 백업으로 보존합니다.',
    connected: false,
    target: '연결 필요',
    pathLabel: '보관 정책',
    path: '월별 Output 패키지',
    sync: '수동 저장',
  },
];

const MODEL_LICENSES_INIT = [
  {
    id: 'codex',
    name: 'Codex',
    icon: 'code',
    status: '등록됨',
    tone: 'success',
    desc: '코드 작성, 리팩터링, 테스트 생성 작업에 사용하는 기본 개인 모델입니다.',
    license: 'codex-team-seat-YS',
    endpoint: 'Collab managed',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    icon: 'settings',
    status: '로컬 확인 필요',
    tone: 'warn',
    desc: '로컬 모델 실행이 필요한 작업에 사용합니다. 팀 저장소의 민감한 문서는 로컬 처리 우선으로 설정할 수 있습니다.',
    license: 'localhost:11434',
    endpoint: 'local',
  },
  {
    id: 'claude',
    name: 'Claude',
    icon: 'sparkles',
    status: '라이선스 미등록',
    tone: 'neutral',
    desc: '장문 문서 검토, 리포트 요약, 기획 문서 정리에 사용할 수 있습니다.',
    license: '',
    endpoint: 'api key required',
  },
];

const COMM_ROWS = [
  { id: 'request_style',  name: '요청 스타일',      desc: '에이전트에게 작업을 지시하는 방식',   kind: 'select', value: '자연어 (한국어)',
    options: ['자연어 (한국어)', '자연어 (영어)', '구조화 템플릿', '코드 스니펫 우선'] },
  { id: 'output_format',  name: '기본 결과물 형식',  desc: '에이전트가 반환하는 기본 출력 형식', kind: 'select', value: 'Markdown',
    options: ['Markdown', 'JSON', '코드 + 설명', 'PR 바디 형식'] },
  { id: 'detail_level',   name: '설명 상세도',       desc: '결과물에 포함되는 설명의 깊이',      kind: 'select', value: '중간 (핵심 설명 포함)',
    options: ['간결 (코드/결과만)', '중간 (핵심 설명 포함)', '상세 (단계별 설명)', '교육적 (이유 포함)'] },
  { id: 'confirm_before', name: '실행 전 확인',      desc: '변경 사항 적용 전 항상 확인 요청',   kind: 'toggle', value: true  },
  { id: 'show_alts',      name: '대안 제시',         desc: '작업 완료 시 대안 접근법도 함께 제시', kind: 'toggle', value: false },
];

const HARNESS_SECTIONS = [
  { id: 'code', title: '실행 환경', icon: 'code', rows: [
    { name: '언어 / 런타임', desc: '에이전트가 코드/테스트를 생성할 때 기본으로 사용하는 실행 환경', kind: 'select', value: 'TypeScript 5.x · Node 20',
      options: ['TypeScript 5.x · Node 20', 'TypeScript 4.x · Node 18', 'JavaScript · Node 20', 'Python 3.12'] },
    { name: 'Formatter',     desc: '하네스가 코드 산출물 정리 시 formatter를 자동 적용',      kind: 'toggle', value: true  },
    { name: 'Semicolons',    desc: '코드 산출물의 세미콜론 사용 정책',                   kind: 'toggle', value: true  },
    { name: 'Import 순서',   desc: '코드 에이전트와 리뷰 에이전트가 공유하는 import 정렬 규칙', kind: 'select', value: 'external → internal → relative',
      options: ['external → internal → relative', 'alphabetical', 'group by directory'] },
  ]},
  { id: 'doc', title: '산출물 형식', icon: 'file', rows: [
    { name: 'PRD 템플릿',     desc: 'Spec Agent에서 Report/Output으로 넘길 때 유지할 문서 구조', kind: 'select', value: 'Notion 표준 · 9 sections',
      options: ['Notion 표준 · 9 sections', 'Lean PRD · 4 sections', '자유 형식'] },
    { name: 'API 스펙 형식',   desc: 'Code/Review Agent가 참조하는 엔드포인트 문서화 방식',          kind: 'select', value: 'OpenAPI 3.1',
      options: ['OpenAPI 3.1', 'GraphQL SDL', 'Markdown table'] },
    { name: '한/영 혼용 허용', desc: '팀 간 공유본에서 한영 혼용을 허용할지 여부', kind: 'toggle', value: true },
  ]},
  { id: 'judge', title: 'AI 판단 게이트', icon: 'activity', rows: [
    { name: '결정 자동화',    desc: '확신도 높은 에이전트 판단은 사람 확인 없이 다음 단계로 전달', kind: 'select', value: '확신도 ≥ 85%',
      options: ['항상 묻기', '확신도 ≥ 70%', '확신도 ≥ 85%', '확신도 ≥ 95%'] },
    { name: '결정 만료 시간', desc: '사람 응답이 없을 때 하네스가 기본 옵션을 적용하기까지 기다리는 시간', kind: 'select', value: '4시간',
      options: ['1시간', '4시간', '24시간', '없음'] },
  ]},
];

const HARNESS_COLLAB_INIT = [
  {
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
  },
  {
    id: 'design-code',
    from: 'Design Agent',
    fromIcon: 'image',
    fromColor: '#B5489E',
    to: 'Code Agent',
    toIcon: 'code',
    toColor: '#10b981',
    trigger: '시안 선택 완료 시',
    handoff: 'Before/After + 상태별 UI 요구사항',
    reviewGate: '구현 전 디자이너 승인',
    conflictRule: '디자인 토큰 우선',
    autoShare: true,
  },
  {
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
  },
];

const FLOW_VIEW_MODES = [
  { id: 'map', label: '제한', icon: 'settings' },
  { id: 'workflow', label: 'Workflow', icon: 'code' },
  { id: 'markdown', label: 'Markdown', icon: 'file' },
];

const FLOW_LIMIT_DEFAULTS = {
  triggerLimit: '승인된 이벤트만',
  contextLimit: '최근 산출물 + 핵심 결정만',
  maxSessionWait: '4시간',
  maxCoordination: '3회',
};

const FLOW_LIMIT_OPTIONS = {
  triggerLimit: ['승인된 이벤트만', '사용자 승인 후', '상위 에이전트 완료 후', '블로킹 이슈 발생 시', '항상 허용'],
  contextLimit: ['최근 산출물 + 핵심 결정만', '8k tokens', '16k tokens', '32k tokens', '전체 미션 컨텍스트'],
  maxSessionWait: ['30분', '1시간', '4시간', '24시간', '없음'],
  maxCoordination: ['1회', '2회', '3회', '5회', '제한 없음'],
};

const withFlowLimits = (flow) => ({
  ...flow,
  limits: { ...FLOW_LIMIT_DEFAULTS, ...(flow.limits || {}) },
});

const defaultWorkflowForFlow = (flow) => {
  const flowWithLimits = withFlowLimits(flow);
  const { limits } = flowWithLimits;
  const flowName = flow.id.replace(/[^a-z0-9-]/gi, '_');
  return `workflow "${flowName}" {
  from "${flow.from}"
  to "${flow.to}"
  limits {
    trigger_limit "${limits.triggerLimit}"
    context_limit "${limits.contextLimit}"
    max_session_wait "${limits.maxSessionWait}"
    max_coordination "${limits.maxCoordination}"
  }
  auto_share ${flow.autoShare ? 'true' : 'false'}
}`;
};

const defaultMarkdownForFlow = (flow) => {
  const flowWithLimits = withFlowLimits(flow);
  const { limits } = flowWithLimits;
  return `# ${flow.from} -> ${flow.to}

## Limits
- 트리거 제한: ${limits.triggerLimit}
- 컨텍스트 제한: ${limits.contextLimit}
- 세션 대기 시간 제한: ${limits.maxSessionWait}
- 최대 조정 제한: ${limits.maxCoordination}

## Auto Share
${flow.autoShare ? 'enabled' : 'manual'}`;
};

const ensureFlowArtifacts = (flow) => {
  const flowWithLimits = withFlowLimits(flow);
  return {
    ...flowWithLimits,
    workflow: flow.workflow && flow.workflow.includes('limits') ? flow.workflow : defaultWorkflowForFlow(flowWithLimits),
    markdown: flow.markdown && flow.markdown.includes('## Limits') ? flow.markdown : defaultMarkdownForFlow(flowWithLimits),
  };
};

// ── Shared UI primitives ──────────────────────────────────────────────────────
const ScopeTag = ({ id, label }) => {
  const m = SCOPE_META[id] || { label: label || id, color: '#6366f1' };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 6,
      fontSize: 11, fontWeight: 500,
      background: `${m.color}1a`, color: m.color,
      border: `1px solid ${m.color}33`,
    }}>{m.label}</span>
  );
};

const FieldLabel = ({ children, sub }) => (
  <div style={{ marginBottom: 6 }}>
    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--fg-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{children}</div>
    {sub && <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', marginTop: 3, lineHeight: 1.45, fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>{sub}</div>}
  </div>
);

const SectionHeader = ({ icon, title, action }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
    <div className="h-stack gap-3">
      <Icon name={icon} size={16} color="var(--fg-muted)"/>
      <h3 style={{ fontSize: 14, fontWeight: 600 }}>{title}</h3>
    </div>
    {action}
  </div>
);

const SettingControl = ({ row, onToggle }) => {
  if (row.kind === 'toggle') return <div className={`toggle${row.value ? ' on' : ''}`} onClick={onToggle}/>;
  return (
    <select className="select" defaultValue={row.value} style={{ minWidth: 200 }}>
      {row.options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
};

// ── AgentConfigCard ───────────────────────────────────────────────────────────
const AgentConfigCard = ({ agent, onChange, activeWorkAreas }) => {
  const [expanded, setExpanded] = useStatePR(false);
  const [addingSkill, setAddingSkill] = useStatePR(false);
  const [addingMcp, setAddingMcp] = useStatePR(false);
  const [newSkill, setNewSkill] = useStatePR('');
  const [newMcp, setNewMcp] = useStatePR('');

  const baseInput = {
    width: '100%', padding: '8px 11px', fontSize: 13, boxSizing: 'border-box',
    background: 'var(--bg-subtle)', border: '1px solid var(--border)',
    borderRadius: 7, color: 'var(--fg)', outline: 'none', fontFamily: 'inherit',
  };

  const InlineAddInput = ({ value, setValue, onConfirm, onCancel }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      <input
        autoFocus value={value} onChange={e => setValue(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') onConfirm(); if (e.key === 'Escape') onCancel(); }}
        style={{
          width: 88, padding: '2px 6px', fontSize: 11.5, outline: 'none',
          background: 'var(--bg-subtle)', border: '1px solid var(--primary)',
          borderRadius: 5, color: 'var(--fg)', fontFamily: 'inherit',
        }}
        placeholder="이름..."
      />
      <button onClick={onConfirm} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', padding: 2, display: 'flex' }}>
        <Icon name="check" size={12}/>
      </button>
      <button onClick={onCancel} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--fg-muted)', padding: 2, display: 'flex' }}>
        <Icon name="x" size={12}/>
      </button>
    </span>
  );

  const confirmSkill = () => {
    if (newSkill.trim()) onChange({ ...agent, skills: [...agent.skills, newSkill.trim()] });
    setNewSkill(''); setAddingSkill(false);
  };
  const confirmMcp = () => {
    if (newMcp.trim()) onChange({ ...agent, mcps: [...agent.mcps, newMcp.trim()] });
    setNewMcp(''); setAddingMcp(false);
  };

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
      {/* Header row */}
      <div onClick={() => setExpanded(e => !e)} style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px',
        background: expanded ? 'var(--bg-elev-1)' : 'var(--bg-subtle)',
        cursor: 'pointer', userSelect: 'none',
        borderBottom: expanded ? '1px solid var(--border)' : 'none',
      }}>
        <div style={{
          width: 34, height: 34, borderRadius: 8, flexShrink: 0,
          background: `${agent.color}18`, border: `1.5px solid ${agent.color}40`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon name={agent.icon} size={15} color={agent.color}/>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 1 }}>{agent.name}</div>
          <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{agent.role}</div>
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          {agent.scope.slice(0, 3).map(s => <ScopeTag key={s} id={s}/>)}
          {agent.scope.length > 3 && (
            <span style={{ fontSize: 11, color: 'var(--fg-muted)', padding: '2px 6px', background: 'var(--bg-elev-2)', borderRadius: 6, border: '1px solid var(--border)' }}>
              +{agent.scope.length - 3}
            </span>
          )}
        </div>
        <Icon name={expanded ? 'chevronDown' : 'chevron'} size={14} color="var(--fg-muted)"/>
      </div>

      {/* Expanded body */}
      {expanded && (
        <div style={{ padding: '20px', background: 'var(--bg-elev-1)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* 에이전트 이름 + 역할 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
            <div>
              <FieldLabel>에이전트 이름</FieldLabel>
              <input value={agent.name} onChange={e => onChange({ ...agent, name: e.target.value })} style={baseInput}/>
            </div>
            <div>
              <FieldLabel>역할 설명</FieldLabel>
              <input value={agent.role} onChange={e => onChange({ ...agent, role: e.target.value })} style={baseInput}/>
            </div>
          </div>

          {/* 작업 범위 */}
          <div>
            <FieldLabel sub="이 에이전트가 담당할 작업 범주를 선택합니다.">작업 범위</FieldLabel>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {activeWorkAreas.map(area => {
                const active = agent.scope.includes(area.id);
                const meta = SCOPE_META[area.id] || { color: '#6366f1' };
                return (
                  <button key={area.id} onClick={() => {
                    const s = active ? agent.scope.filter(x => x !== area.id) : [...agent.scope, area.id];
                    onChange({ ...agent, scope: s });
                  }} style={{
                    padding: '4px 11px', borderRadius: 7, fontSize: 12, fontWeight: 500,
                    cursor: 'pointer', fontFamily: 'inherit', transition: 'all 100ms',
                    background: active ? `${meta.color}18` : 'var(--bg-subtle)',
                    border: `1.5px solid ${active ? meta.color : 'var(--border)'}`,
                    color: active ? meta.color : 'var(--fg-muted)',
                  }}>
                    {area.label.split(' · ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 작업 지침 */}
          <div>
            <FieldLabel sub="이 에이전트가 항상 따라야 할 지침, 제약 사항, 커스텀 에이전트와의 협업 규칙을 작성합니다.">작업 지침</FieldLabel>
            <textarea
              value={agent.instructions}
              onChange={e => onChange({ ...agent, instructions: e.target.value })}
              rows={4}
              placeholder="예: 다른 에이전트에 위임 시 컨텍스트를 반드시 포함하세요. 모든 출력은 팀 템플릿 형식을 따릅니다."
              style={{ ...baseInput, marginTop: 6, resize: 'vertical', lineHeight: 1.65, padding: '10px 12px' }}
            />
          </div>

          {/* Skill + MCP */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <FieldLabel>Skill</FieldLabel>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                {agent.skills.map(s => (
                  <span key={s} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px', borderRadius: 6, fontSize: 11.5,
                    background: `${agent.color}0d`, border: `1px solid ${agent.color}30`, color: agent.color,
                  }}>
                    <Icon name="sparkles" size={10}/>
                    {s}
                    <button onClick={() => onChange({ ...agent, skills: agent.skills.filter(x => x !== s) })}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: agent.color, display: 'flex', opacity: 0.6 }}>
                      <Icon name="x" size={10}/>
                    </button>
                  </span>
                ))}
                {addingSkill
                  ? <InlineAddInput value={newSkill} setValue={setNewSkill} onConfirm={confirmSkill} onCancel={() => { setNewSkill(''); setAddingSkill(false); }}/>
                  : <button onClick={() => setAddingSkill(true)} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 3, padding: '3px 8px',
                      borderRadius: 6, fontSize: 11.5, background: 'none', border: '1px dashed var(--border)',
                      color: 'var(--fg-muted)', cursor: 'pointer', fontFamily: 'inherit',
                    }}><Icon name="plus" size={10}/> 추가</button>
                }
              </div>
            </div>
            <div>
              <FieldLabel>MCP</FieldLabel>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                {agent.mcps.map(m => (
                  <span key={m} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px', borderRadius: 6, fontSize: 11.5,
                    background: 'var(--bg-elev-2)', border: '1px solid var(--border)', color: 'var(--fg)',
                  }}>
                    <Icon name="link" size={10}/>
                    {m}
                    <button onClick={() => onChange({ ...agent, mcps: agent.mcps.filter(x => x !== m) })}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--fg-muted)', display: 'flex', opacity: 0.7 }}>
                      <Icon name="x" size={10}/>
                    </button>
                  </span>
                ))}
                {addingMcp
                  ? <InlineAddInput value={newMcp} setValue={setNewMcp} onConfirm={confirmMcp} onCancel={() => { setNewMcp(''); setAddingMcp(false); }}/>
                  : <button onClick={() => setAddingMcp(true)} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 3, padding: '3px 8px',
                      borderRadius: 6, fontSize: 11.5, background: 'none', border: '1px dashed var(--border)',
                      color: 'var(--fg-muted)', cursor: 'pointer', fontFamily: 'inherit',
                    }}><Icon name="plus" size={10}/> 추가</button>
                }
              </div>
            </div>
          </div>

          {/* 초기화 스크립트 */}
          <div>
            <FieldLabel sub="에이전트 세션 시작 시 실행되는 설정 스크립트입니다.">초기화 스크립트</FieldLabel>
            <textarea
              value={agent.script}
              onChange={e => onChange({ ...agent, script: e.target.value })}
              rows={5}
              spellCheck={false}
              style={{
                ...baseInput, marginTop: 6, resize: 'vertical',
                fontFamily: '"JetBrains Mono", "Fira Code", Consolas, monospace',
                fontSize: 12, lineHeight: 1.7,
                background: '#16191f', color: '#a9b1c1', border: '1px solid #2a2d36', borderRadius: 8,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

// ── WorkAreaGrid ──────────────────────────────────────────────────────────────
const WorkAreaGrid = ({ areas, enabled, onToggle, onAddCustom }) => {
  const [adding, setAdding] = useStatePR(false);
  const [customLabel, setCustomLabel] = useStatePR('');
  const [customDesc, setCustomDesc] = useStatePR('');

  const handleAdd = () => {
    if (customLabel.trim()) {
      onAddCustom({ id: `custom-${Date.now()}`, label: customLabel.trim(), desc: customDesc.trim() || '커스텀 작업 범주', isDefault: false, isCustom: true });
    }
    setCustomLabel(''); setCustomDesc(''); setAdding(false);
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 10 }}>
        {areas.map(a => {
          const active = enabled.has(a.id);
          return (
            <button key={a.id} onClick={() => onToggle(a.id)} style={{
              padding: '10px 12px', borderRadius: 10, textAlign: 'left', position: 'relative',
              background: active ? 'var(--primary-bg, #6366f118)' : 'var(--bg-subtle)',
              border: `1.5px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
              cursor: 'pointer', color: 'inherit', fontFamily: 'inherit', transition: 'all 100ms',
            }}>
              {a.isDefault && (
                <span style={{
                  position: 'absolute', top: 6, right: 6, fontSize: 9, padding: '1px 5px', borderRadius: 4, fontWeight: 600,
                  background: active ? 'var(--primary)' : 'var(--bg-elev-2)',
                  color: active ? 'var(--fg-on-primary)' : 'var(--fg-muted)',
                }}>기본</span>
              )}
              <div style={{ fontSize: 12.5, fontWeight: 600, color: active ? 'var(--primary-soft-fg)' : 'var(--fg)', marginBottom: 2, paddingRight: a.isDefault ? 28 : 0 }}>
                {a.label}
              </div>
              <div style={{ fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.3 }}>{a.desc}</div>
            </button>
          );
        })}
      </div>
      {adding ? (
        <div style={{ border: '1.5px dashed var(--primary)', borderRadius: 10, padding: '14px', background: 'var(--primary-bg, #6366f108)' }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              autoFocus value={customLabel} onChange={e => setCustomLabel(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setAdding(false); }}
              placeholder="작업 범주 이름"
              style={{ flex: 1, padding: '7px 10px', fontSize: 12.5, background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 7, color: 'var(--fg)', outline: 'none', fontFamily: 'inherit' }}
            />
            <input
              value={customDesc} onChange={e => setCustomDesc(e.target.value)}
              placeholder="간단한 설명 (선택)"
              style={{ flex: 2, padding: '7px 10px', fontSize: 12.5, background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 7, color: 'var(--fg)', outline: 'none', fontFamily: 'inherit' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
            <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>취소</Button>
            <Button variant="secondary" size="sm" icon="check" onClick={handleAdd}>추가</Button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: '9px 14px', borderRadius: 9, width: '100%', fontSize: 12.5,
          background: 'none', border: '1.5px dashed var(--border)', color: 'var(--fg-muted)',
          cursor: 'pointer', fontFamily: 'inherit', transition: 'all 100ms',
        }}>
          <Icon name="plus" size={13}/> 작업 범주 추가
        </button>
      )}
    </div>
  );
};

// ── Repository settings ───────────────────────────────────────────────────────
const TeamRepositorySettings = () => {
  const [repos, setRepos] = useStatePR(TEAM_REPOSITORIES_INIT);
  const updateRepo = (id, patch) => setRepos(prev => prev.map(repo => repo.id === id ? { ...repo, ...patch } : repo));

  return (
    <div className="card">
      <SectionHeader icon="folder" title="팀 저장소 설정"
        action={<Button variant="secondary" icon="plus" size="sm">저장소 연결</Button>}
      />
      <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 14, lineHeight: 1.55 }}>
        팀에서 생성되는 문서형 산출물과 미션 내용을 저장할 위치를 설정합니다. Notion은 문서 데이터베이스,
        GitHub는 코드·스펙·마크다운 리포트 저장소로 사용됩니다.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
        {repos.map(repo => (
          <div key={repo.id} style={{
            border: `1.5px solid ${repo.connected ? 'var(--primary)' : 'var(--border)'}`,
            background: repo.connected ? 'var(--primary-soft)' : 'var(--bg-subtle)',
            borderRadius: 12,
            padding: 14,
            minWidth: 0,
          }}>
            <div className="h-stack between" style={{ alignItems: 'flex-start', gap: 10, marginBottom: 12 }}>
              <div className="h-stack gap-3" style={{ minWidth: 0 }}>
                <span style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: 'var(--bg-inset)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <Icon name={repo.icon} size={15} color={repo.connected ? 'var(--primary-soft-fg)' : 'var(--fg-muted)'}/>
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="u-truncate" style={{ fontSize: 13.5, fontWeight: 700 }}>{repo.title}</div>
                  <div style={{ fontSize: 11, color: repo.connected ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', marginTop: 2 }}>{repo.kind}</div>
                </div>
              </div>
              <div className={`toggle${repo.connected ? ' on' : ''}`} onClick={() => updateRepo(repo.id, { connected: !repo.connected })}/>
            </div>

            <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55, minHeight: 56, marginBottom: 12 }}>{repo.desc}</div>

            <div className="v-stack gap-2">
              <div>
                <FieldLabel>대상</FieldLabel>
                <input className="input" value={repo.target} onChange={e => updateRepo(repo.id, { target: e.target.value })} style={{ height: 32, fontSize: 12.5 }}/>
              </div>
              <div>
                <FieldLabel>{repo.pathLabel}</FieldLabel>
                <input className="input" value={repo.path} onChange={e => updateRepo(repo.id, { path: e.target.value })} style={{ height: 32, fontSize: 12.5 }}/>
              </div>
              <div className="h-stack between" style={{
                border: '1px solid var(--border)',
                borderRadius: 8,
                background: 'var(--bg-inset)',
                padding: '8px 10px',
              }}>
                <span style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}>동작 방식</span>
                <span style={{fontSize:11,fontWeight:500,color:repo.connected ? 'var(--success)' : 'var(--fg-subtle)'}}>{repo.sync}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Personal model license settings ───────────────────────────────────────────
const ModelLicenseSettings = () => {
  const [models, setModels] = useStatePR(MODEL_LICENSES_INIT);
  const [defaultModel, setDefaultModel] = useStatePR('codex');
  const updateModel = (id, patch) => setModels(prev => prev.map(model => model.id === id ? { ...model, ...patch } : model));

  return (
    <div className="card">
      <SectionHeader icon="settings" title="AI 모델 라이선스"
        action={null}
      />
      <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 14, lineHeight: 1.55 }}>
        개인 프리셋에서는 내가 사용할 모델 공급자와 라이선스를 등록합니다. 현재 애플리케이션은 Codex, Ollama, Claude 모델만 지원합니다.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, marginBottom: 14 }}>
        {models.map(model => {
          const active = defaultModel === model.id;
          return (
            <div key={model.id} style={{
              border: `1.5px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
              background: active ? 'var(--primary-soft)' : 'var(--bg-subtle)',
              borderRadius: 12,
              padding: 14,
            }}>
              <div className="h-stack between" style={{ alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                <div className="h-stack gap-3">
                  <span style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: 'var(--bg-inset)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Icon name={model.icon} size={15} color={active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)'}/>
                  </span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{model.name}</div>
                    <div style={{ fontSize: 11, color: active ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)', marginTop: 2 }}>{model.endpoint}</div>
                  </div>
                </div>
                <span style={{fontSize:11,fontWeight:500,color:TONE_COL[model.tone]}}>{model.status}</span>
              </div>

              <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55, minHeight: 58, marginBottom: 12 }}>{model.desc}</div>

              <div className="v-stack gap-2">
                <div>
                  <FieldLabel>라이선스 / 엔드포인트</FieldLabel>
                  <input
                    className="input"
                    value={model.license}
                    placeholder={model.id === 'claude' ? 'Claude API key 또는 라이선스 ID' : '라이선스 또는 로컬 엔드포인트'}
                    onChange={e => updateModel(model.id, { license: e.target.value, status: e.target.value ? '등록됨' : '라이선스 미등록', tone: e.target.value ? 'success' : 'neutral' })}
                    style={{ height: 32, fontSize: 12.5 }}
                  />
                </div>
                <button onClick={() => setDefaultModel(model.id)} style={{
                  height: 30,
                  borderRadius: 7,
                  border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                  background: active ? 'var(--primary)' : 'var(--bg-elev-1)',
                  color: active ? 'var(--fg-on-primary)' : 'var(--fg-muted)',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: 12,
                  fontWeight: 700,
                }}>
                  {active ? '기본 모델' : '기본으로 사용'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        border: '1px solid var(--border)',
        borderRadius: 10,
        background: 'var(--bg-subtle)',
        padding: '12px 14px',
        fontSize: 12.5,
        color: 'var(--fg-muted)',
        lineHeight: 1.6,
      }}>
        등록되지 않은 모델은 개인 작업에서 선택할 수 없습니다. 팀 산출물에 적용되는 모델 정책은 팀 프리셋을 우선하며,
        개인 프리셋은 내 로컬 작업과 개인 에이전트 실행에만 적용됩니다.
      </div>
    </div>
  );
};

// ── TeamPresetView ────────────────────────────────────────────────────────────
const TeamPresetView = ({ workAreas, enabledAreas, onWorkAreasChange, onEnabledChange }) => {
  const [agents, setAgents] = useStatePR(TEAM_AGENTS_INIT);
  const [files, setFiles] = useStatePR(DOMAIN_FILES_INIT);

  useEffectPR(() => {
    window.COLLAB_TEAM_PRESET = {
      workAreas,
      enabledAreaIds: Array.from(enabledAreas),
      agents,
    };
  }, [workAreas, enabledAreas, agents]);

  const updateAgent = (updated) => setAgents(prev => prev.map(a => a.id === updated.id ? updated : a));
  const addAgent = () => setAgents(prev => [...prev, {
    id: `agent-${Date.now()}`, name: '새 에이전트', color: '#6366f1', icon: 'settings',
    role: '역할을 입력하세요', scope: [], instructions: '', skills: [], mcps: [], script: '',
  }]);

  const activeAreas = workAreas.filter(w => enabledAreas.has(w.id));

  return (
    <div className="v-stack gap-4">
      {/* 팀 작업 범주 */}
      <div className="card">
        <SectionHeader icon="list" title="팀 작업 범주"
          action={<span style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}>기본 4개 · {enabledAreas.size}개 활성화</span>}
        />
        <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 14, lineHeight: 1.55 }}>
          팀에서 운용하는 작업 범주를 정의합니다. 활성화된 범주는 에이전트 역할 설정과 개인 프리셋의 담당 범위에 반영됩니다.
        </div>
        <WorkAreaGrid
          areas={workAreas}
          enabled={enabledAreas}
          onToggle={(id) => onEnabledChange(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; })}
          onAddCustom={(area) => { onWorkAreasChange(prev => [...prev, area]); onEnabledChange(prev => new Set([...prev, area.id])); }}
        />
      </div>

      {/* 팀 저장소 설정 */}
      <TeamRepositorySettings/>

      {/* 팀 에이전트 구성 */}
      <div className="card">
        <SectionHeader icon="settings" title="팀 에이전트 구성"
          action={<Button variant="secondary" icon="plus" size="sm" onClick={addAgent}>에이전트 추가</Button>}
        />
        <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 14, lineHeight: 1.55 }}>
          팀 내 운용되는 에이전트의 역할, 지침, 도구를 설정합니다. 카드를 클릭해 상세 설정을 펼치세요.
        </div>
        <div className="v-stack gap-2">
          {agents.map(a => (
            <AgentConfigCard key={a.id} agent={a} onChange={updateAgent} activeWorkAreas={activeAreas.length ? activeAreas : BUILT_IN_WORK_AREAS}/>
          ))}
        </div>
      </div>

      {/* 유비쿼터스 언어 & 도메인 지식 */}
      <div className="card">
        <SectionHeader icon="file" title="유비쿼터스 언어 & 도메인 지식"
          action={
            <div className="h-stack gap-2">
              <Button variant="ghost" icon="attach" size="sm">파일 업로드</Button>
              <Button variant="secondary" icon="plus" size="sm">소스 연결</Button>
            </div>
          }
        />
        <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 12, lineHeight: 1.55 }}>
          팀 내 공유되는 도메인 언어 파일 · 글로서리 · 데이터 모델을 등록하면 모든 에이전트가 컨텍스트로 참조합니다.
        </div>
        <div className="v-stack gap-2">
          {files.map(f => (
            <div key={f.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
              background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 9,
            }}>
              <Icon name={f.icon} size={15} color="var(--fg-muted)"/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{f.name}</div>
                <div style={{ fontSize: 11, color: 'var(--fg-muted)' }}>출처: {f.source} · {f.updated} 업데이트</div>
              </div>
              <button onClick={() => setFiles(prev => prev.filter(x => x.id !== f.id))} style={{
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--fg-muted)',
                padding: 4, borderRadius: 4, display: 'flex', alignItems: 'center',
              }}>
                <Icon name="x" size={13}/>
              </button>
            </div>
          ))}
          {files.length === 0 && (
            <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--fg-muted)', fontSize: 13 }}>
              연결된 도메인 지식 파일이 없습니다
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ── PersonalPresetView ────────────────────────────────────────────────────────
const PersonalPresetView = ({ allWorkAreas, enabledTeamAreas }) => {
  const [myRole, setMyRole] = useStatePR('풀스택 개발자 · 기술 리드');
  const [myAreas, setMyAreas] = useStatePR(() => new Set(['front', 'back', 'design']));
  const [agents, setAgents] = useStatePR(PERSONAL_AGENTS_INIT);

  const updateAgent = (updated) => setAgents(prev => prev.map(a => a.id === updated.id ? updated : a));
  const addAgent = () => setAgents(prev => [...prev, {
    id: `pa-${Date.now()}`, name: '새 개인 에이전트', color: '#6366f1', icon: 'settings',
    role: '역할을 입력하세요', scope: [], instructions: '', skills: [], mcps: [], script: '',
  }]);

  const activeTeamAreas = allWorkAreas.filter(w => enabledTeamAreas.has(w.id));

  const toggleMyArea = (id) => setMyAreas(prev => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  return (
    <div className="v-stack gap-4">
      {/* 내 역할 & 담당 작업 범위 */}
      <div className="card">
        <SectionHeader icon="users" title="내 역할 & 담당 작업 범위"/>
        <div style={{ marginBottom: 16 }}>
          <FieldLabel>역할 설명</FieldLabel>
          <input
            value={myRole} onChange={e => setMyRole(e.target.value)}
            style={{
              width: '100%', padding: '9px 12px', fontSize: 13.5, boxSizing: 'border-box',
              background: 'var(--bg-subtle)', border: '1px solid var(--border)',
              borderRadius: 8, color: 'var(--fg)', outline: 'none', fontFamily: 'inherit',
            }}
          />
          <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', marginTop: 5 }}>
            에이전트가 작업 위임 또는 확인 요청 시 이 역할 정보를 참조합니다.
          </div>
        </div>
        <FieldLabel sub="팀에서 활성화된 작업 범주 중 내가 직접 담당하는 범위를 선택합니다.">담당 작업 범위</FieldLabel>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 8 }}>
          {activeTeamAreas.map(a => {
            const active = myAreas.has(a.id);
            return (
              <button key={a.id} onClick={() => toggleMyArea(a.id)} style={{
                padding: '10px 12px', borderRadius: 10, textAlign: 'left',
                background: active ? 'var(--primary-bg, #6366f118)' : 'var(--bg-subtle)',
                border: `1.5px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                cursor: 'pointer', color: 'inherit', fontFamily: 'inherit', transition: 'all 100ms',
              }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: active ? 'var(--primary-soft-fg)' : 'var(--fg)', marginBottom: 2 }}>
                  {a.label}
                </div>
                <div style={{ fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.3 }}>{a.desc}</div>
              </button>
            );
          })}
          {activeTeamAreas.length === 0 && (
            <div style={{ gridColumn: '1 / -1', padding: '16px', textAlign: 'center', color: 'var(--fg-muted)', fontSize: 12.5, background: 'var(--bg-subtle)', borderRadius: 10, border: '1px dashed var(--border)' }}>
              팀 프리셋에서 작업 범주를 먼저 활성화하세요.
            </div>
          )}
        </div>
      </div>

      {/* AI 모델 라이선스 */}
      <ModelLicenseSettings/>

      {/* 개인 에이전트 설정 */}
      <div className="card">
        <SectionHeader icon="sparkles" title="개인 에이전트 설정"
          action={<Button variant="secondary" icon="plus" size="sm" onClick={addAgent}>에이전트 추가</Button>}
        />
        <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 14, lineHeight: 1.55 }}>
          팀 에이전트를 오버라이드하거나, 내 작업에만 사용되는 개인 에이전트를 구성합니다. 지침과 스크립트는 팀 설정 위에 적용됩니다.
        </div>
        <div className="v-stack gap-2">
          {agents.map(a => (
            <AgentConfigCard key={a.id} agent={a} onChange={updateAgent} activeWorkAreas={activeTeamAreas.length ? activeTeamAreas : BUILT_IN_WORK_AREAS}/>
          ))}
        </div>
      </div>
    </div>
  );
};

const FlowModeTabs = ({ mode, onMode }) => (
  <div className="tab-rail" style={{ width: 260, flexShrink: 0 }}>
    {FLOW_VIEW_MODES.map(m => (
      <button key={m.id} className={`tab${mode === m.id ? ' on' : ''}`} onClick={() => onMode(m.id)} title={m.label}>
        <Icon name={m.icon} size={13}/>
        {m.label}
      </button>
    ))}
  </div>
);

const FlowAgentNode = ({ label, icon, color, align = 'left' }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 10, minWidth: 0,
    justifyContent: align === 'right' ? 'flex-end' : 'flex-start',
  }}>
    {align === 'right' && <div className="u-truncate" style={{ fontSize: 13, fontWeight: 700 }}>{label}</div>}
    <span style={{
      width: 34, height: 34, borderRadius: 9,
      background: `${color}1f`,
      border: `1px solid ${color}45`,
      color,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
    }}>
      <Icon name={icon} size={15}/>
    </span>
    {align !== 'right' && <div className="u-truncate" style={{ fontSize: 13, fontWeight: 700 }}>{label}</div>}
  </div>
);

const getFlowGraphNodes = (flows) => {
  const preferred = {
    'Spec Agent': { x: 18, y: 32 },
    'Design Agent': { x: 18, y: 72 },
    'Code Agent': { x: 56, y: 52 },
    'Review Agent': { x: 84, y: 52 },
  };
  const byName = new Map();
  flows.forEach(flow => {
    if (!byName.has(flow.from)) {
      byName.set(flow.from, { name: flow.from, icon: flow.fromIcon, color: flow.fromColor });
    }
    if (!byName.has(flow.to)) {
      byName.set(flow.to, { name: flow.to, icon: flow.toIcon, color: flow.toColor });
    }
  });
  const nodes = Array.from(byName.values());
  const unknownCount = nodes.filter(node => !preferred[node.name]).length || 1;
  let unknownIndex = 0;
  return nodes.map((node, i) => {
    if (preferred[node.name]) return { ...node, ...preferred[node.name] };
    const angle = (-90 + (360 / unknownCount) * unknownIndex++) * Math.PI / 180;
    return {
      ...node,
      x: 50 + Math.cos(angle) * 34,
      y: 52 + Math.sin(angle) * 30,
      order: i,
    };
  });
};

const FlowRelationshipGraph = ({ flows, activeFlowId, onActiveFlow }) => {
  const nodes = getFlowGraphNodes(flows);
  const nodeByName = new Map(nodes.map(node => [node.name, node]));
  const activeFlow = flows.find(flow => flow.id === activeFlowId) || flows[0];

  return (
    <div style={{
      border: '1px solid var(--border)',
      borderRadius: 12,
      background: 'var(--bg-inset)',
      padding: 14,
      marginBottom: 14,
      overflow: 'hidden',
    }}>
      <div className="h-stack between" style={{ marginBottom: 10, gap: 12 }}>
        <div className="h-stack gap-2">
          <Icon name="branch" size={14} color="var(--primary)"/>
          <div style={{ fontSize: 13, fontWeight: 700 }}>관계 그래프</div>
        </div>
        <div className="h-stack gap-2">
          <span style={{fontSize:11,color:'var(--fg-subtle)'}}>{flows.filter(flow => flow.autoShare).length} 자동 · {flows.filter(flow => !flow.autoShare).length} 수동</span>
        </div>
      </div>

      <div style={{
        position: 'relative',
        height: 260,
        border: '1px solid var(--border)',
        borderRadius: 10,
        background: 'var(--bg-subtle)',
      }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
          <defs>
            <marker id="flow-graph-arrow-primary" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--primary)"/>
            </marker>
            <marker id="flow-graph-arrow-muted" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--fg-subtle)"/>
            </marker>
          </defs>
          {flows.map((flow, i) => {
            const from = nodeByName.get(flow.from);
            const to = nodeByName.get(flow.to);
            if (!from || !to) return null;
            const selected = activeFlowId ? activeFlowId === flow.id : i === 0;
            const dy = Math.abs(from.y - to.y);
            const curve = 14 + dy * 0.35;
            const path = `M ${from.x} ${from.y} C ${from.x + curve} ${from.y}, ${to.x - curve} ${to.y}, ${to.x} ${to.y}`;
            return (
              <path
                key={flow.id}
                d={path}
                fill="none"
                stroke={selected ? 'var(--primary)' : flow.autoShare ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)'}
                strokeWidth={selected ? 0.72 : 0.48}
                strokeDasharray={flow.autoShare ? 'none' : '2 2'}
                opacity={selected ? 0.95 : 0.62}
                markerEnd={selected || flow.autoShare ? 'url(#flow-graph-arrow-primary)' : 'url(#flow-graph-arrow-muted)'}
                style={{ cursor: 'pointer' }}
                onClick={() => onActiveFlow(flow.id)}
              />
            );
          })}
        </svg>

        {flows.map((flow, i) => {
          const from = nodeByName.get(flow.from);
          const to = nodeByName.get(flow.to);
          if (!from || !to) return null;
          const selected = activeFlowId ? activeFlowId === flow.id : i === 0;
          return (
            <button key={flow.id} onClick={() => onActiveFlow(flow.id)} style={{
              position: 'absolute',
              left: `${(from.x + to.x) / 2}%`,
              top: `${(from.y + to.y) / 2 - 7}%`,
              transform: 'translate(-50%, -50%)',
              maxWidth: 184,
              padding: '5px 8px',
              borderRadius: 7,
              border: `1px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
              background: selected ? 'var(--primary)' : 'var(--bg-elev-2)',
              color: selected ? 'var(--fg-on-primary)' : 'var(--fg-muted)',
              fontSize: 10.5,
              fontWeight: 700,
              fontFamily: 'inherit',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              boxShadow: selected ? 'var(--shadow-sm)' : 'none',
            }}>
              {flow.trigger}
            </button>
          );
        })}

        {nodes.map(node => {
          const selected = activeFlow && (activeFlow.from === node.name || activeFlow.to === node.name);
          const outCount = flows.filter(flow => flow.from === node.name).length;
          const inCount = flows.filter(flow => flow.to === node.name).length;
          return (
            <div key={node.name} style={{
              position: 'absolute',
              left: `${node.x}%`,
              top: `${node.y}%`,
              transform: 'translate(-50%, -50%)',
              width: 146,
              minHeight: 70,
              borderRadius: 10,
              border: `1.5px solid ${selected ? node.color : 'var(--border)'}`,
              background: selected ? `${node.color}16` : 'var(--bg-elev-1)',
              boxShadow: selected ? 'var(--shadow-md)' : 'var(--shadow-sm)',
              padding: 10,
            }}>
              <div className="h-stack gap-2" style={{ marginBottom: 8 }}>
                <span style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: `${node.color}22`,
                  color: node.color,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <Icon name={node.icon} size={14}/>
                </span>
                <div className="u-truncate" style={{ fontSize: 12.5, fontWeight: 800, minWidth: 0 }}>{node.name}</div>
              </div>
              <div className="h-stack gap-2">
                <span style={{ fontSize: 10.5, color: 'var(--fg-muted)' }}>in {inCount}</span>
                <span style={{ width: 3, height: 3, borderRadius: 999, background: 'var(--fg-subtle)' }}/>
                <span style={{ fontSize: 10.5, color: 'var(--fg-muted)' }}>out {outCount}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const FlowArtifactEditor = ({ label, sub, value, onChange, rows, mono = false, action }) => (
  <div>
    <div className="h-stack between" style={{ alignItems: 'flex-end', gap: 12, marginBottom: 6 }}>
      <FieldLabel sub={sub}>{label}</FieldLabel>
      {action}
    </div>
    <textarea
      className="input"
      value={value}
      onChange={e => onChange(e.target.value)}
      rows={rows}
      spellCheck={false}
      style={{
        minHeight: rows * 22,
        resize: 'vertical',
        fontFamily: mono ? '"JetBrains Mono", "Fira Code", Consolas, monospace' : 'inherit',
        fontSize: mono ? 12 : 12.5,
        lineHeight: mono ? 1.65 : 1.7,
        background: mono ? '#16191f' : 'var(--bg-elev-2)',
        color: mono ? '#a9b1c1' : 'var(--fg)',
        borderColor: mono ? '#2a2d36' : 'var(--border)',
      }}
    />
  </div>
);

const MarkdownPreview = ({ source = '' }) => {
  const lines = source.split('\n');
  return (
    <div style={{
      border: '1px solid var(--border)',
      borderRadius: 10,
      background: 'var(--bg-inset)',
      padding: 14,
      minHeight: 180,
      maxHeight: 320,
      overflow: 'auto',
      fontSize: 12.5,
      lineHeight: 1.7,
      color: 'var(--fg-muted)',
    }}>
      {lines.map((line, i) => {
        const text = line.trim();
        if (!text) return <div key={i} style={{ height: 8 }}/>;
        if (text.startsWith('# ')) {
          return <h3 key={i} style={{ fontSize: 15, color: 'var(--fg-strong)', margin: '0 0 6px', fontWeight: 700 }}>{text.slice(2)}</h3>;
        }
        if (text.startsWith('## ')) {
          return <div key={i} style={{ fontSize: 11, color: 'var(--fg-subtle)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 8 }}>{text.slice(3)}</div>;
        }
        if (text.startsWith('- ')) {
          return (
            <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', color: 'var(--fg-muted)' }}>
              <span style={{ color: 'var(--primary)', marginTop: 1 }}>•</span>
              <span>{text.slice(2)}</span>
            </div>
          );
        }
        return <div key={i} style={{ color: 'var(--fg-muted)' }}>{text}</div>;
      })}
    </div>
  );
};

const FlowLimitField = ({ label, sub, value, options, onChange }) => (
  <div style={{
    border: '1px solid var(--border)',
    borderRadius: 10,
    background: 'var(--bg-subtle)',
    padding: 12,
    minWidth: 0,
  }}>
    <FieldLabel sub={sub}>{label}</FieldLabel>
    <select className="select" value={value} onChange={e => onChange(e.target.value)} style={{ width: '100%' }}>
      {options.map(option => <option key={option}>{option}</option>)}
    </select>
  </div>
);

const HarnessFlowCard = ({ flow, onChange, selected, onSelect }) => {
  const [mode, setMode] = useStatePR('map');
  const setPatch = (patch) => onChange(flow.id, patch);
  const limits = { ...FLOW_LIMIT_DEFAULTS, ...(flow.limits || {}) };
  const updateLimit = (key, value) => setPatch({ limits: { ...limits, [key]: value } });
  const syncArtifacts = () => setPatch({
    workflow: defaultWorkflowForFlow({ ...flow, limits }),
    markdown: defaultMarkdownForFlow({ ...flow, limits }),
  });

  return (
    <div onMouseEnter={onSelect} style={{
      border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
      borderRadius: 12,
      background: flow.autoShare ? 'var(--primary-soft)' : 'var(--bg-subtle)',
      padding: 14,
      boxShadow: selected ? 'var(--shadow-sm)' : 'none',
    }}>
      <div className="h-stack between" style={{ alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
        <div className="h-stack gap-3" style={{ minWidth: 0 }}>
          <span style={{
            width: 32, height: 32, borderRadius: 8,
            background: `${flow.fromColor}1f`,
            color: flow.fromColor,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Icon name={flow.fromIcon} size={15}/>
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="h-stack gap-2" style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 3 }}>
              <span>{flow.from}</span>
              <Icon name="chevron" size={12} color="var(--fg-subtle)"/>
              <span>{flow.to}</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--fg-muted)' }}>
              {limits.triggerLimit} · {limits.contextLimit} · 대기 {limits.maxSessionWait} · 조정 {limits.maxCoordination}
            </div>
          </div>
        </div>
        <div className="h-stack gap-2" style={{ alignItems: 'center' }}>
          <FlowModeTabs mode={mode} onMode={setMode}/>
          <div className={`toggle${flow.autoShare ? ' on' : ''}`} onClick={() => setPatch({ autoShare: !flow.autoShare })}/>
        </div>
      </div>

      {mode === 'map' && (
        <div className="v-stack gap-3">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
            <FlowLimitField
              label="트리거 제한"
              sub="이 연결을 시작할 수 있는 조건"
              value={limits.triggerLimit}
              options={FLOW_LIMIT_OPTIONS.triggerLimit}
              onChange={value => updateLimit('triggerLimit', value)}
            />
            <FlowLimitField
              label="컨텍스트 제한"
              sub="다음 에이전트가 참조할 기억 범위"
              value={limits.contextLimit}
              options={FLOW_LIMIT_OPTIONS.contextLimit}
              onChange={value => updateLimit('contextLimit', value)}
            />
            <FlowLimitField
              label="세션 대기 시간 제한"
              sub="응답 없이 유지할 최대 시간"
              value={limits.maxSessionWait}
              options={FLOW_LIMIT_OPTIONS.maxSessionWait}
              onChange={value => updateLimit('maxSessionWait', value)}
            />
            <FlowLimitField
              label="최대 조정 제한"
              sub="에이전트 간 재협의 한도"
              value={limits.maxCoordination}
              options={FLOW_LIMIT_OPTIONS.maxCoordination}
              onChange={value => updateLimit('maxCoordination', value)}
            />
          </div>
        </div>
      )}

      {mode === 'workflow' && (
        <FlowArtifactEditor
          label="AI Workflow Script"
          sub="하네스가 에이전트 간 실행 제한을 해석할 수 있는 스크립트 표현입니다."
          value={flow.workflow}
          onChange={workflow => setPatch({ workflow })}
          rows={9}
          mono
          action={<Button variant="ghost" size="sm" icon="sparkles" onClick={syncArtifacts}>필드에서 다시 생성</Button>}
        />
      )}

      {mode === 'markdown' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 0.95fr)', gap: 12 }}>
          <FlowArtifactEditor
            label="Markdown 문서"
            sub="팀 문서나 GitHub 리포트에 그대로 저장할 협업 플로우 설명입니다."
            value={flow.markdown}
            onChange={markdown => setPatch({ markdown })}
            rows={10}
            mono
            action={<Button variant="ghost" size="sm" icon="sparkles" onClick={syncArtifacts}>필드에서 다시 생성</Button>}
          />
          <div>
            <FieldLabel sub="현재 Markdown 원문을 문서 형태로 확인합니다.">문서 미리보기</FieldLabel>
            <MarkdownPreview source={flow.markdown}/>
          </div>
        </div>
      )}
    </div>
  );
};

// ── HarnessPresetView ─────────────────────────────────────────────────────────
const HarnessPresetView = ({ state, setState }) => {
  const [commState, setCommState] = useStatePR(() => {
    const s = {};
    COMM_ROWS.forEach(r => { s[r.id] = r.value; });
    return s;
  });
  const [flows, setFlows] = useStatePR(() => HARNESS_COLLAB_INIT.map(ensureFlowArtifacts));
  const [activeFlowId, setActiveFlowId] = useStatePR(HARNESS_COLLAB_INIT[0]?.id || null);
  const updateFlow = (id, patch) => setFlows(prev => prev.map(flow => flow.id === id ? { ...flow, ...patch } : flow));

  return (
  <div className="v-stack gap-4">
    <div className="card">
      <SectionHeader icon="activity" title="커뮤니케이션 하네스"/>
      <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 14, lineHeight: 1.55 }}>
        에이전트에게 작업을 요청하는 방식과 산출물이 사용자에게 전달되는 기본 형식을 설정합니다. 이 설정은 모든 에이전트 협업 플로우의 공통 입출력 규칙으로 사용됩니다.
      </div>
      {COMM_ROWS.map(r => (
        <div key={r.id} className="setting-row">
          <div className="meta">
            <div className="name">{r.name}</div>
            <div className="desc">{r.desc}</div>
          </div>
          <SettingControl
            row={{ ...r, value: commState[r.id] }}
            onToggle={() => setCommState(prev => ({ ...prev, [r.id]: !prev[r.id] }))}
          />
        </div>
      ))}
    </div>

    <div className="card">
      <SectionHeader icon="branch" title="에이전트 협업 플로우"
        action={<span style={{fontSize:11,color:'var(--fg-subtle)'}}>{flows.filter(f => f.autoShare).length}/{flows.length} 자동 전달</span>}
      />
      <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 14, lineHeight: 1.55 }}>
        각 에이전트 관계의 트리거, 컨텍스트, 세션 대기 시간, 조정 횟수 제한을 설정합니다.
      </div>
      <FlowRelationshipGraph flows={flows} activeFlowId={activeFlowId} onActiveFlow={setActiveFlowId}/>
      <div className="v-stack gap-3">
        {flows.map(flow => (
          <HarnessFlowCard
            key={flow.id}
            flow={flow}
            onChange={updateFlow}
            selected={activeFlowId === flow.id}
            onSelect={() => setActiveFlowId(flow.id)}
          />
        ))}
      </div>
    </div>

    {HARNESS_SECTIONS.map(s => (
      <div key={s.id} className="card">
        <div className="h-stack gap-3" style={{ marginBottom: 14 }}>
          <Icon name={s.icon} size={16} color="var(--fg-muted)"/>
          <h3 style={{ fontSize: 14, fontWeight: 600 }}>{s.title}</h3>
        </div>
        {s.rows.map(r => (
          <div key={r.name} className="setting-row">
            <div className="meta">
              <div className="name">{r.name}</div>
              <div className="desc">{r.desc}</div>
            </div>
            <SettingControl
              row={{ ...r, value: state[`${s.id}.${r.name}`] }}
              onToggle={() => setState(prev => ({ ...prev, [`${s.id}.${r.name}`]: !prev[`${s.id}.${r.name}`] }))}
            />
          </div>
        ))}
      </div>
    ))}
  </div>
  );
};

// ── Root ──────────────────────────────────────────────────────────────────────
const Preset = () => {
  const [tier, setTier] = useStatePR('team');
  const [workAreas, setWorkAreas] = useStatePR(BUILT_IN_WORK_AREAS);
  const [enabledAreas, setEnabledAreas] = useStatePR(
    () => new Set(BUILT_IN_WORK_AREAS.filter(a => a.isDefault).map(a => a.id))
  );
  const [harnessState, setHarnessState] = useStatePR(() => {
    const init = {};
    HARNESS_SECTIONS.forEach(s => s.rows.forEach(r => { init[`${s.id}.${r.name}`] = r.value; }));
    return init;
  });

  const inheritHint = {
    team:    <>모든 프로젝트에 적용되는 기본 규칙입니다. 변경 내용은 팀 프리셋 이력에 기록됩니다.</>,
    harness: <>팀 프리셋 위에서 동작하는 실행 하네스입니다. 에이전트 간 관계의 실행 제한과 사용자 확인 시점을 조정합니다.</>,
    personal: <>팀/하네스 설정을 상속하되 내 작업 환경과 모델 라이선스만 개인적으로 오버라이드합니다.</>,
  };

  return (
    <div className="v-stack gap-6">
      {/* Header */}
      <div className="h-stack between">
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Engineering Preset</h2>
          <div style={{ color: 'var(--fg-muted)', fontSize: 13.5 }}>
            팀 작업 범주부터 에이전트 역할·지침·도구까지, AI 협업 규칙을 계층별로 정의합니다.
          </div>
        </div>
        <div className="h-stack gap-2">
          <Button variant="ghost">변경 사항 취소</Button>
          <Button variant="secondary" icon="check">저장</Button>
          <Button icon="sparkles">저장 후 미션 적용</Button>
        </div>
      </div>

      {/* Tier tabs */}
      <div style={{ display: 'flex', gap: 10 }}>
        {PRESET_TIERS.map(t => (
          <button key={t.id} onClick={() => setTier(t.id)} style={{
            flex: 1, padding: '14px 16px',
            background: tier === t.id ? 'var(--bg-elev-1)' : 'var(--bg-subtle)',
            border: `1.5px solid ${tier === t.id ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 12, cursor: 'pointer', textAlign: 'left',
            transition: 'all 120ms var(--ease)', color: 'inherit', fontFamily: 'inherit',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: tier === t.id ? 'var(--primary-soft-fg)' : 'var(--fg)' }}>
                {t.label}
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.4 }}>{t.desc}</div>
          </button>
        ))}
      </div>

      {/* Inheritance hint */}
      <div className="card compact" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-elev-2)' }}>
        <Icon name="branch" size={15} color="var(--primary)"/>
        <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.5 }}>{inheritHint[tier]}</div>
      </div>

      {/* Tab content */}
      {tier === 'team'     && <TeamPresetView workAreas={workAreas} enabledAreas={enabledAreas} onWorkAreasChange={setWorkAreas} onEnabledChange={setEnabledAreas}/>}
      {tier === 'harness'  && <HarnessPresetView state={harnessState} setState={setHarnessState}/>}
      {tier === 'personal' && <PersonalPresetView allWorkAreas={workAreas} enabledTeamAreas={enabledAreas}/>}
    </div>
  );
};

Object.assign(window, {
  Preset,
  PRESET_WORK_AREAS: BUILT_IN_WORK_AREAS,
  PRESET_SCOPE_META: SCOPE_META,
  PRESET_TEAM_AGENTS: TEAM_AGENTS_INIT,
  COLLAB_TEAM_PRESET: window.COLLAB_TEAM_PRESET || {
    workAreas: BUILT_IN_WORK_AREAS,
    enabledAreaIds: BUILT_IN_WORK_AREAS.filter(area => area.isDefault).map(area => area.id),
    agents: TEAM_AGENTS_INIT,
  },
});
