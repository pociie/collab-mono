/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS, TONE_COL */
const { useState: useStateDash } = React;

// ── Data ──────────────────────────────────────────────────────────

const TEAM = [
  { id: 'js', name: '이지수', initials: 'JL', color: '#8E97E8', role: 'PM' },
  { id: 'mk', name: '김민지', initials: 'MK', color: '#D070BC', role: 'Design' },
  { id: 'ps', name: '박성호', initials: 'PS', color: '#3BB371', role: 'Backend' },
  { id: 'yc', name: '최윤재', initials: 'YC', color: '#E3A53A', role: 'iOS' },
  { id: 'ys', name: '유승현', initials: 'YS', color: 'var(--primary)', role: 'Design' },
];

const MISSIONS = [
  {
    id: 'M-1042', title: '결제 모듈 PRD 작성',
    status: 'progress', owner: 'js', due: '5월 28일', agents: ['spec', 'doc'], priority: 'high',
    description: '토스 SDK 기반 결제 모듈 PRD. 결제 플로우, API 스펙, 보안 요구사항을 포함합니다.',
    checklist: [
      { id: 1, text: '사용자 스토리 정의', done: true },
      { id: 2, text: 'API 요구사항 정리', done: true },
      { id: 3, text: '결제 플로우 다이어그램', done: false },
      { id: 4, text: '비기능 요구사항 (보안/성능)', done: false },
    ],
  },
  {
    id: 'M-1041', title: '로그인 화면 디자인 3안',
    status: 'done', owner: 'mk', due: '5월 26일', agents: ['design'], priority: 'normal',
    description: '소셜 로그인 및 이메일 로그인을 지원하는 로그인 화면 디자인 3개 안 제작.',
    checklist: [
      { id: 1, text: '화면 설계', done: true },
      { id: 2, text: '와이어프레임 3안', done: true },
      { id: 3, text: '디자인 검수', done: true },
      { id: 4, text: '개발 핸드오프', done: true },
    ],
  },
  {
    id: 'M-1040', title: '결제 검증 QA 시나리오',
    status: 'progress', owner: 'ps', due: '5월 30일', agents: ['qa', 'code'], priority: 'normal',
    description: '결제 프로세스 전반의 QA 시나리오 작성. 정상/오류/엣지케이스를 포함합니다.',
    checklist: [
      { id: 1, text: '테스트 케이스 목록 정의', done: true },
      { id: 2, text: '결제 정상 플로우 시나리오', done: true },
      { id: 3, text: '오류/예외 시나리오', done: false },
      { id: 4, text: '엣지케이스 정리', done: false },
    ],
  },
  {
    id: 'M-1039', title: 'API 스펙 문서화 (v2.1)',
    status: 'wait', owner: 'ys', due: '6월 03일', agents: ['doc'], priority: 'low',
    description: 'v2.1 API 변경사항 정리 및 개발자용 레퍼런스 문서 업데이트.',
    checklist: [
      { id: 1, text: '변경 API 목록 정리', done: false },
      { id: 2, text: '레퍼런스 문서 작성', done: false },
      { id: 3, text: '코드 예제 추가', done: false },
    ],
  },
  {
    id: 'M-1038', title: 'iOS 푸시 알림 권한 플로우',
    status: 'progress', owner: 'yc', due: '5월 29일', agents: ['design', 'code'], priority: 'normal',
    description: 'iOS 14+ 푸시 알림 권한 요청 플로우 및 설정 화면 디자인/구현.',
    checklist: [
      { id: 1, text: '권한 요청 UI 디자인', done: true },
      { id: 2, text: '권한 거부 시 fallback 정의', done: false },
      { id: 3, text: '구현 및 QA', done: false },
    ],
  },
  {
    id: 'M-1037', title: '주간 리포트 자동 생성',
    status: 'wait', owner: 'js', due: '6월 05일', agents: ['report'], priority: 'low',
    description: '매주 금요일 프로젝트 진행 현황을 자동 집계하여 Slack에 발행하는 리포트 자동화.',
    checklist: [
      { id: 1, text: '데이터 소스 정의', done: false },
      { id: 2, text: '리포트 포맷 설계', done: false },
      { id: 3, text: '자동화 스크립트 작성', done: false },
    ],
  },
  {
    id: 'M-1036', title: '온보딩 카피 리뷰',
    status: 'done', owner: 'mk', due: '5월 24일', agents: ['doc'], priority: 'normal',
    description: '신규 사용자 온보딩 플로우의 UX 카피 리뷰 및 한국어 문구 수정.',
    checklist: [
      { id: 1, text: '카피 검토', done: true },
      { id: 2, text: '수정 제안', done: true },
      { id: 3, text: '최종 확인', done: true },
    ],
  },
];

// ── Per-mission plan detail (steps, adjustments, outputs) ─────────

const MISSION_PLAN_DATA = {
  'M-1042': {
    stack: ['토스페이먼츠 SDK v1.9', 'Stripe Elements', 'TypeScript', 'Node.js'],
    riskNote: '섹션 3 에러 케이스 미완성 시 QA 단계 블로킹 가능. 토스 SDK 최신 버전 의존성 확인 필요.',
    participants: ['js', 'mk', 'ps'],
    steps: [
      { id: 's1', label: '컨텍스트 수집', agent: 'spec', status: 'done',
        detail: '결제 흐름 분석, Stripe + 토스 SDK 문서 검토 완료',
        outputs: [{ name: '토스 SDK 분석 노트', type: 'doc' }] },
      { id: 's2', label: 'PRD 섹션 1–2', agent: 'spec', status: 'done',
        detail: '개요 및 결제 흐름 정의 완료',
        outputs: [{ name: 'PRD 초안 v0.2', type: 'doc' }] },
      { id: 's3', label: 'PRD 섹션 3 · 에러 케이스', agent: 'spec', status: 'active',
        detail: '에러 케이스 및 네트워크 타임아웃 시나리오 작성 중',
        adjustments: [
          { id: 'a1', agent: 'code', label: '구현 방식 조정 요청', selected: 'B',
            options: [
              { id: 'A', label: '표준 REST', desc: '기존 방식 유지. 별도 SDK 없음' },
              { id: 'B', label: 'Toss Payments SDK', desc: '국내 최적. 위젯 방식 커스터마이징', tag: '국내 최적',
                code: "import { loadTossPayments } from '@tosspayments/tosspayments-sdk';\nconst toss = await loadTossPayments(process.env.TOSS_CLIENT_KEY);" },
              { id: 'C', label: 'Stripe Elements', desc: '해외 결제 확장성 확보' },
            ]},
          { id: 'a2', agent: 'design', label: '결제 화면 시안 선택 요청', selected: 'B',
            options: [
              { id: 'A', label: '시안 A', desc: '카드형 인라인 결제', wireframe: true },
              { id: 'B', label: '시안 B', desc: '심플 카드형 (현재 선택)', wireframe: true },
              { id: 'C', label: '시안 C', desc: '풀페이지 결제 플로우', wireframe: true },
            ]},
        ], outputs: [] },
      { id: 's4', label: '결제 화면 와이어프레임', agent: 'design', status: 'done',
        detail: '와이어 3안 생성, B 선택',
        outputs: [{ name: '결제 화면 와이어프레임 3안', type: 'design' }] },
      { id: 's5', label: 'QA 시나리오', agent: 'qa', status: 'pending',
        detail: '대기 중 (Spec 완료 후 시작)', outputs: [] },
    ],
  },
  'M-1040': {
    participants: ['ps', 'yc'],
    steps: [
      { id: 's1', label: '테스트 케이스 목록', agent: 'qa', status: 'done',
        detail: '테스트 케이스 목록 정의 완료', outputs: [] },
      { id: 's2', label: '정상 플로우 시나리오', agent: 'qa', status: 'done',
        detail: '결제 정상 플로우 시나리오 작성 완료',
        outputs: [{ name: 'QA 시나리오 v0.1', type: 'doc' }] },
      { id: 's3', label: '오류/예외 시나리오', agent: 'qa', status: 'active',
        detail: '오류 및 예외 케이스 작성 중',
        adjustments: [
          { id: 'a1', agent: 'code', label: '에러 코드 표준 확인 요청', selected: null,
            options: [
              { id: 'A', label: 'HTTP 상태 코드', desc: '표준 HTTP 에러 코드 사용 (400/500 계열)' },
              { id: 'B', label: '커스텀 에러 코드', desc: '토스 SDK 에러 코드 체계 매핑' },
            ]},
        ], outputs: [] },
      { id: 's4', label: '엣지케이스 정리', agent: 'qa', status: 'pending',
        detail: '대기 중', outputs: [] },
    ],
  },
  'M-1038': {
    participants: ['yc', 'mk'],
    steps: [
      { id: 's1', label: '권한 요청 UI 디자인', agent: 'design', status: 'done',
        detail: '권한 요청 화면 디자인 완료',
        outputs: [{ name: '권한 요청 UI 디자인', type: 'design' }] },
      { id: 's2', label: 'Fallback UI 정의', agent: 'design', status: 'active',
        detail: '거부 시 fallback 화면 디자인 중',
        adjustments: [
          { id: 'a1', agent: 'design', label: 'Fallback UI 방향 선택', selected: null,
            options: [
              { id: 'A', label: '배너 스타일', desc: '앱 내 배너로 재요청 유도', wireframe: true },
              { id: 'B', label: '모달 방식', desc: '전체 화면 모달로 설정 안내', wireframe: true },
            ]},
        ], outputs: [] },
      { id: 's3', label: '구현 및 QA', agent: 'code', status: 'pending',
        detail: '대기 중', outputs: [] },
    ],
  },
};

const STATUS_LABEL   = { wait: '대기', progress: '진행', done: '완료', block: '차단' };
const STATUS_TONE    = { wait: 'neutral', progress: 'info', done: 'success', block: 'danger' };
const PRIORITY_LABEL = { high: '높음', normal: '보통', low: '낮음' };

const ALL_AGENT_KINDS = ['spec', 'code', 'design', 'qa', 'doc', 'report'];

// ── StatCard (unchanged) ──────────────────────────────────────────

const StatCard = ({ label, value, delta, hint }) => (
  <div className="card compact">
    <div style={{fontSize: 11.5, color: 'var(--fg-subtle)', fontWeight: 500, letterSpacing: '0.04em'}}>{label}</div>
    <div className="h-stack gap-2" style={{marginTop: 8, alignItems: 'baseline'}}>
      <div style={{fontSize: 28, fontWeight: 600, lineHeight: 1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em'}}>
        {value}
      </div>
      {delta && <div style={{fontSize: 12, color: delta.startsWith('+') ? 'var(--success)' : 'var(--fg-muted)'}}>{delta}</div>}
    </div>
    {hint && <div style={{marginTop: 8, fontSize: 11.5, color: 'var(--fg-muted)'}}>{hint}</div>}
  </div>
);

// ── MissionRow ────────────────────────────────────────────────────

const MissionRow = ({ m, selected = false, onClick, dense = false }) => {
  const owner = TEAM.find(t => t.id === m.owner);
  const doneChecks = (m.checklist || []).filter(c => c.done).length;
  const totalChecks = (m.checklist || []).length;
  const isHigh = m.priority === 'high';

  return (
    <div
      className="mission-row"
      style={{
        ...(dense ? {padding: '10px 4px', gridTemplateColumns: '20px 1fr 80px 90px 32px'} : {}),
        cursor: 'pointer',
        boxShadow: selected
          ? 'inset 3px 0 0 var(--primary)'
          : isHigh ? 'inset 3px 0 0 var(--warn)'
          : 'inset 3px 0 0 transparent',
        background: selected ? 'var(--primary-soft)' : undefined,
        transition: 'background 120ms var(--ease)',
      }}
      onClick={onClick}
    >
      <div style={{display: 'flex', justifyContent: 'center'}}>
        <span className={`dot-${m.status}`} style={{width: 8, height: 8, borderRadius: 999, background: 'currentColor'}}/>
      </div>
      <div style={{minWidth: 0}}>
        <div className="h-stack gap-2" style={{marginBottom: 2}}>
          <span className="mono" style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{m.id}</span>
          {isHigh && <span style={{fontSize: 10, color: 'var(--warn)'}}>● 긴급</span>}
        </div>
        <div className="u-truncate" style={{fontSize: 13.5, fontWeight: 500}}>{m.title}</div>
        {!dense && (
          <div className="h-stack gap-2" style={{marginTop: 4}}>
            {m.agents.map(a => (
              <span key={a} className="chip" style={{height: 18, padding: '0 6px', fontSize: 10.5, gap: 4}}>
                <AgentAvatar kind={a} size={10}/>
                <span style={{textTransform: 'capitalize'}}>{AGENTS[a].name}</span>
              </span>
            ))}
            {totalChecks > 0 && (
              <span style={{fontSize: 10.5, color: doneChecks === totalChecks ? 'var(--success)' : 'var(--fg-subtle)', marginLeft: 2}}>
                {doneChecks}/{totalChecks}
              </span>
            )}
          </div>
        )}
      </div>
      <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[STATUS_TONE[m.status]]}}>
        <span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[STATUS_TONE[m.status]],flexShrink:0}}/>
        {STATUS_LABEL[m.status]}
      </span>
      <div className="h-stack gap-2">
        {owner && <Avatar initials={owner.initials} color={owner.color} size={20}/>}
        <span style={{fontSize: 12, color: 'var(--fg-muted)'}}>{m.due}</span>
      </div>
      <button className="icon-btn" onClick={e => e.stopPropagation()}><Icon name="more" size={14}/></button>
    </div>
  );
};

// ── MissionDetailPanel (모달로 대체됨 — MissionEditModal 참조) ─────

const MissionDetailPanel = ({ mission, onClose }) => {
  const planData = MISSION_PLAN_DATA[mission.id] || null;

  const steps = planData?.steps || (mission.checklist || []).map((c, i, arr) => ({
    id: `c${c.id}`, label: c.text,
    agent: (mission.agents || [])[0] || 'spec',
    status: c.done ? 'done' : arr.slice(0, i).every(x => x.done) ? 'active' : 'pending',
    detail: '', adjustments: [], outputs: [],
  }));

  const defaultStepId = (steps.find(s => s.status === 'active') || steps[0])?.id || null;

  const [selStepId,     setSelStepId]     = useStateDash(defaultStepId);
  const [adjSel,        setAdjSel]        = useStateDash(() => {
    const init = {};
    if (planData) planData.steps.forEach(s =>
      (s.adjustments || []).forEach(a => { if (a.selected) init[a.id] = a.selected; })
    );
    return init;
  });
  const [comments,      setComments]      = useStateDash({});
  const [commentInputs, setCommentInputs] = useStateDash({});
  const [status,        setStatus]        = useStateDash(mission.status);

  const selStep      = steps.find(s => s.id === selStepId);
  const participants = planData?.participants
    ? planData.participants.map(id => TEAM.find(t => t.id === id)).filter(Boolean)
    : [TEAM.find(t => t.id === mission.owner)].filter(Boolean);
  const doneCount    = steps.filter(s => s.status === 'done').length;
  const pct          = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
  const allOutputs   = (planData?.steps || []).flatMap(s =>
    (s.outputs || []).map(o => ({ ...o, stepLabel: s.label }))
  );

  const addComment = (adjId) => {
    const text = (commentInputs[adjId] || '').trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    setComments(prev => ({ ...prev, [adjId]: [...(prev[adjId] || []), { text, author: '유승현', time: now }] }));
    setCommentInputs(prev => ({ ...prev, [adjId]: '' }));
  };

  const SECTION = { fontSize: 10, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 };

  return (
    <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>

      {/* Header */}
      <div className="h-stack between" style={{padding: '11px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0}}>
        <div className="h-stack gap-2">
          <span className="mono" style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{mission.id}</span>
          <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[STATUS_TONE[status]]}}>
            <span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[STATUS_TONE[status]],flexShrink:0}}/>
            {STATUS_LABEL[status]}
          </span>
          <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>· {mission.due}</span>
        </div>
        <button className="icon-btn" onClick={onClose}><Icon name="x" size={14}/></button>
      </div>

      {/* Two-column body */}
      <div style={{flex: 1, display: 'grid', gridTemplateColumns: '196px 1fr', minHeight: 0, overflow: 'hidden'}}>

        {/* ── Left: mission info + step list ── */}
        <div style={{borderRight: '1px solid var(--border)', overflowY: 'auto', display: 'flex', flexDirection: 'column'}}>

          {/* Mission summary */}
          <div style={{padding: '12px', borderBottom: '1px solid var(--border)'}}>
            <div style={{fontSize: 13, fontWeight: 600, lineHeight: 1.4, marginBottom: 5}}>{mission.title}</div>
            {mission.description && (
              <div style={{fontSize: 11, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: 9}}>{mission.description}</div>
            )}

            {/* Progress bar */}
            <div style={{marginBottom: 9}}>
              <div className="h-stack between" style={{marginBottom: 3}}>
                <span style={SECTION}>진행</span>
                <span className="mono" style={{fontSize: 10, color: 'var(--fg-subtle)'}}>{doneCount}/{steps.length}</span>
              </div>
              <div style={{height: 3, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden'}}>
                <div style={{height: '100%', width: `${pct}%`, background: pct === 100 ? 'var(--success)' : 'var(--primary)', transition: 'width 200ms var(--ease)'}}/>
              </div>
            </div>

            {/* Participants */}
            <div>
              <div style={{...SECTION, marginBottom: 5}}>참여자</div>
              <div className="h-stack gap-1" style={{flexWrap: 'wrap'}}>
                {participants.map(p => (
                  <div key={p.id} title={`${p.name} · ${p.role}`}>
                    <Avatar initials={p.initials} color={p.color} size={22}/>
                  </div>
                ))}
              </div>
            </div>

            {/* Stack chips */}
            {planData?.stack && (
              <div style={{marginTop: 9, display: 'flex', flexWrap: 'wrap', gap: 4}}>
                {planData.stack.map(s => (
                  <span key={s} style={{fontSize: 9.5, padding: '2px 5px', borderRadius: 4, background: 'var(--bg-inset)', border: '1px solid var(--border)', color: 'var(--fg-subtle)'}}>{s}</span>
                ))}
              </div>
            )}
          </div>

          {/* Step list */}
          <div style={{flex: 1, padding: '8px 4px'}}>
            <div style={{...SECTION, padding: '0 8px', marginBottom: 5}}>단계</div>
            {steps.map((s, i) => {
              const isActive = s.status === 'active';
              const isDone   = s.status === 'done';
              const isSel    = selStepId === s.id;
              const agCol    = (AGENTS[s.agent] || {}).color || 'var(--fg-subtle)';
              const pendAdj  = (s.adjustments || []).filter(a => !adjSel[a.id]).length;
              return (
                <div key={s.id} onClick={() => setSelStepId(s.id)} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8, padding: '6px 8px',
                  borderRadius: 6, cursor: 'pointer',
                  background: isSel ? 'var(--primary-soft)' : 'transparent',
                  transition: 'background 100ms var(--ease)',
                }}>
                  <div style={{
                    width: 16, height: 16, borderRadius: '50%', flexShrink: 0, marginTop: 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--bg-elev-1)',
                    border: `1.5px solid ${isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--border-strong)'}`,
                  }}>
                    {isDone
                      ? <Icon name="check" size={8} color="white"/>
                      : isActive
                      ? <span style={{width: 5, height: 5, borderRadius: '50%', background: 'white', display: 'block'}}/>
                      : <span style={{fontSize: 8, color: 'var(--fg-subtle)', fontWeight: 700}}>{i + 1}</span>}
                  </div>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 11.5, fontWeight: isSel || isActive ? 600 : 400, color: isDone ? 'var(--fg-muted)' : 'var(--fg)', lineHeight: 1.4}}>{s.label}</div>
                    {isActive && (
                      <div className="h-stack gap-1" style={{marginTop: 2}}>
                        <AgentAvatar kind={s.agent} size={10}/>
                        <span style={{fontSize: 10, color: agCol}}>{(AGENTS[s.agent] || {}).name}</span>
                        {pendAdj > 0 && (
                          <span style={{fontSize: 9, background: 'rgba(227,165,58,0.15)', color: 'var(--warn)', padding: '1px 4px', borderRadius: 3, fontWeight: 600}}>조정 {pendAdj}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Outputs summary */}
          {allOutputs.length > 0 && (
            <div style={{padding: '8px 12px', borderTop: '1px solid var(--border)'}}>
              <div style={{...SECTION, marginBottom: 6}}>산출물</div>
              {allOutputs.map((o, i) => (
                <div key={i} className="h-stack gap-2" style={{padding: '4px 0', borderBottom: i < allOutputs.length - 1 ? '1px solid var(--border)' : 'none'}}>
                  <Icon name={o.type === 'design' ? 'image' : o.type === 'code' ? 'code' : 'file'} size={11} color="var(--fg-subtle)"/>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div className="u-truncate" style={{fontSize: 11, fontWeight: 500}}>{o.name}</div>
                    <div style={{fontSize: 10, color: 'var(--fg-subtle)'}}>{o.stepLabel}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Right: step detail + adjustment requests ── */}
        <div style={{overflowY: 'auto', padding: '14px'}}>
          {selStep ? (
            <>
              {/* Step header */}
              <div style={{marginBottom: 14}}>
                <div className="h-stack gap-2" style={{marginBottom: 4}}>
                  <AgentAvatar kind={selStep.agent} size={16}/>
                  <span style={{fontSize: 11.5, color: (AGENTS[selStep.agent] || {}).color || 'var(--fg-muted)', fontWeight: 500}}>
                    {(AGENTS[selStep.agent] || {}).name} Agent
                  </span>
                  {selStep.status === 'active'  && <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>진행 중</span>}
                  {selStep.status === 'done'    && <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--success)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--success)',flexShrink:0}}/>완료</span>}
                  {selStep.status === 'pending' && <span style={{fontSize:11,color:'var(--fg-subtle)'}}>대기</span>}
                </div>
                <div style={{fontSize: 14, fontWeight: 600, marginBottom: 4}}>{selStep.label}</div>
                {selStep.detail && (
                  <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55}}>{selStep.detail}</div>
                )}
              </div>

              {/* Agent adjustment request cards */}
              {(selStep.adjustments || []).length > 0 && (
                <div style={{marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12}}>
                  {selStep.adjustments.map(adj => {
                    const selOpt     = adjSel[adj.id] || adj.selected;
                    const adjComments = comments[adj.id] || [];
                    return (
                      <div key={adj.id} style={{background: 'var(--bg-elev-2)', borderRadius: 10, border: '1px solid var(--border)', overflow: 'hidden'}}>

                        {/* Card header */}
                        <div className="h-stack gap-2" style={{padding: '9px 12px', borderBottom: '1px solid var(--border)', background: 'var(--bg-subtle)'}}>
                          <AgentAvatar kind={adj.agent} size={18}/>
                          <span style={{fontSize: 12, fontWeight: 600}}>
                            {(AGENTS[adj.agent] || {}).name} · {adj.label}
                          </span>
                          {selOpt && (
                            <span style={{marginLeft: 'auto', fontSize: 10, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', padding: '2px 7px', borderRadius: 999, fontWeight: 600}}>
                              {selOpt}안 선택됨
                            </span>
                          )}
                        </div>

                        {/* Options */}
                        <div style={{padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 7}}>
                          {adj.options.map(opt => {
                            const isSel = selOpt === opt.id;
                            return (
                              <div key={opt.id} onClick={() => setAdjSel(prev => ({...prev, [adj.id]: opt.id}))} style={{
                                padding: '9px 11px', borderRadius: 8, cursor: 'pointer',
                                border: `1.5px solid ${isSel ? 'var(--primary)' : 'var(--border)'}`,
                                background: isSel ? 'var(--primary-soft)' : 'var(--bg)',
                                transition: 'all 120ms var(--ease)',
                              }}>
                                <div className="h-stack gap-2" style={{marginBottom: (opt.code || opt.wireframe) ? 7 : 0}}>
                                  <span style={{
                                    width: 13, height: 13, borderRadius: '50%', flexShrink: 0,
                                    border: `2px solid ${isSel ? 'var(--primary)' : 'var(--border-strong)'}`,
                                    background: isSel ? 'var(--primary)' : 'transparent',
                                    boxShadow: isSel ? 'inset 0 0 0 2px var(--bg)' : 'none',
                                    display: 'inline-block',
                                  }}/>
                                  <span style={{fontSize: 12.5, fontWeight: isSel ? 600 : 400}}>{opt.id} · {opt.label}</span>
                                  {opt.tag && (
                                    <span style={{fontSize: 9.5, background: 'rgba(111,181,178,0.18)', color: '#4BAAA8', padding: '1px 5px', borderRadius: 3, fontWeight: 600}}>{opt.tag}</span>
                                  )}
                                </div>
                                {opt.desc && <div style={{fontSize: 11.5, color: 'var(--fg-muted)', paddingLeft: 21}}>{opt.desc}</div>}
                                {opt.code && (
                                  <pre style={{
                                    margin: '6px 0 0 21px', padding: '8px 10px',
                                    background: 'var(--bg-inset)', borderRadius: 6,
                                    fontSize: 10.5, color: 'var(--fg-muted)',
                                    fontFamily: 'var(--font-mono)', lineHeight: 1.6,
                                    overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all',
                                  }}>{opt.code}</pre>
                                )}
                                {opt.wireframe && (
                                  <div style={{
                                    margin: '6px 0 0 21px', height: 52, background: 'var(--bg-inset)',
                                    borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    border: '1px dashed var(--border)',
                                  }}>
                                    <span style={{fontSize: 10, color: 'var(--fg-subtle)'}}>Wireframe Preview</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Existing comments */}
                        {adjComments.length > 0 && (
                          <div style={{borderTop: '1px solid var(--border)', padding: '8px 12px', background: 'var(--bg-subtle)'}}>
                            {adjComments.map((c, i) => (
                              <div key={i} className="h-stack gap-2" style={{marginBottom: i < adjComments.length - 1 ? 8 : 0, alignItems: 'flex-start'}}>
                                <Avatar initials="YS" color="var(--primary)" size={18}/>
                                <div style={{flex: 1, minWidth: 0}}>
                                  <div className="h-stack gap-2" style={{marginBottom: 2}}>
                                    <span style={{fontSize: 11, fontWeight: 600}}>{c.author}</span>
                                    <span style={{fontSize: 10, color: 'var(--fg-subtle)'}}>{c.time}</span>
                                  </div>
                                  <div style={{fontSize: 12, color: 'var(--fg)', lineHeight: 1.5}}>{c.text}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Comment input */}
                        <div style={{padding: '8px 12px', borderTop: '1px solid var(--border)', display: 'flex', gap: 7, alignItems: 'center', background: 'var(--bg)'}}>
                          <Avatar initials="YS" color="var(--primary)" size={20}/>
                          <input
                            value={commentInputs[adj.id] || ''}
                            onChange={e => setCommentInputs(prev => ({...prev, [adj.id]: e.target.value}))}
                            onKeyDown={e => e.key === 'Enter' && addComment(adj.id)}
                            placeholder="조정 내용에 코멘트..."
                            style={{
                              flex: 1, background: 'var(--bg-inset)', border: '1px solid var(--border)',
                              borderRadius: 6, padding: '5px 9px', fontSize: 12,
                              color: 'var(--fg)', fontFamily: 'inherit', outline: 'none',
                            }}
                          />
                          <button onClick={() => addComment(adj.id)} style={{
                            padding: '4px 10px', borderRadius: 6, fontSize: 11.5, fontWeight: 600,
                            background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer', flexShrink: 0,
                          }}>반영</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Step outputs */}
              {(selStep.outputs || []).length > 0 && (
                <div style={{marginBottom: 14}}>
                  <div style={{...SECTION, marginBottom: 7}}>산출물</div>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 7}}>
                    {selStep.outputs.map((o, i) => (
                      <div key={i} className="h-stack gap-3" style={{padding: '9px 11px', background: 'var(--bg-elev-2)', borderRadius: 8, border: '1px solid var(--border)'}}>
                        <div style={{width: 30, height: 30, borderRadius: 6, background: 'var(--bg-inset)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                          <Icon name={o.type === 'design' ? 'image' : o.type === 'code' ? 'code' : 'file'} size={13} color="var(--fg-subtle)"/>
                        </div>
                        <div style={{flex: 1, minWidth: 0}}>
                          <div className="u-truncate" style={{fontSize: 12.5, fontWeight: 500}}>{o.name}</div>
                          <div style={{fontSize: 11, color: 'var(--fg-subtle)', textTransform: 'capitalize'}}>{o.type}</div>
                        </div>
                        <button className="icon-btn"><Icon name="link" size={12}/></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Done step — no adjustments */}
              {selStep.status === 'done' && (selStep.adjustments || []).length === 0 && selStep.detail && (
                <div style={{padding: '10px 12px', background: 'rgba(59,179,113,0.06)', border: '1px solid rgba(59,179,113,0.2)', borderRadius: 8, display: 'flex', gap: 8, alignItems: 'flex-start'}}>
                  <Icon name="check" size={13} color="var(--success)"/>
                  <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.5}}>{selStep.detail}</div>
                </div>
              )}

              {/* Pending step */}
              {selStep.status === 'pending' && (
                <div style={{padding: '10px 12px', background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', gap: 8, alignItems: 'flex-start'}}>
                  <Icon name="clock" size={13} color="var(--fg-subtle)"/>
                  <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.5}}>{selStep.detail || '이전 단계 완료 후 시작 예정'}</div>
                </div>
              )}

              {/* Risk note */}
              {planData?.riskNote && selStep.status === 'active' && (
                <div style={{marginTop: 12, padding: '9px 11px', background: 'rgba(227,165,58,0.07)', border: '1px solid rgba(227,165,58,0.22)', borderRadius: 8, display: 'flex', gap: 7, alignItems: 'flex-start'}}>
                  <Icon name="alert-triangle" size={12} color="var(--warn)"/>
                  <span style={{fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.5}}>{planData.riskNote}</span>
                </div>
              )}
            </>
          ) : (
            <div>
              <div style={{fontSize: 14, fontWeight: 600, marginBottom: 8}}>{mission.title}</div>
              <div style={{fontSize: 13, color: 'var(--fg-muted)', lineHeight: 1.65}}>{mission.description}</div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="h-stack gap-2" style={{padding: '10px 14px', borderTop: '1px solid var(--border)', flexShrink: 0}}>
        <Button variant="ghost" size="sm" icon="play">워크스페이스 실행</Button>
        <span style={{flex: 1}}/>
        <Button size="sm">저장</Button>
      </div>
    </div>
  );
};

// ── MissionEditModal ──────────────────────────────────────────────

const AGENT_DESC = {
  spec: '기획 · PRD · 요구사항 문서 작성', code: '코드 구현 · 리뷰 · 스파이크',
  design: 'UI/UX 디자인 · 와이어프레임',   qa: '테스트 케이스 · QA 시나리오',
  doc: 'API 스펙 · 기술 문서화',           report: '리포트 자동화 · 데이터 집계',
};
const CATEGORIES_ALL = ['기획', '디자인', '개발', 'QA', '문서화', '데이터', '인프라', '기타'];

const MissionEditModal = ({ mission, onClose, onOpenWorkspace }) => {
  const planData = MISSION_PLAN_DATA[mission.id] || null;

  const initSteps = planData?.steps || (mission.checklist || []).map((c, i, arr) => ({
    id: `c${c.id}`, label: c.text, agent: (mission.agents || [])[0] || 'spec',
    status: c.done ? 'done' : arr.slice(0, i).every(x => x.done) ? 'active' : 'pending',
    detail: '',
  }));

  const [tab,        setTab]        = useStateDash('overview');
  const [title,      setTitle]      = useStateDash(mission.title);
  const [desc,       setDesc]       = useStateDash(mission.description || '');
  const [status,     setStatus]     = useStateDash(mission.status);
  const [priority,   setPriority]   = useStateDash(mission.priority);
  const [assignee,   setAssignee]   = useStateDash(mission.owner || 'ys');
  const [steps,      setSteps]      = useStateDash(initSteps);
  const [newStepText, setNewStepText] = useStateDash('');

  const mkGoal = (id, text, extra = {}) => ({
    id, text, editing: false, aiInstr: '', showAI: false,
    expanded: false, desc: '', attachments: [],
    ...extra,
  });

  const [goals, setGoals] = useStateDash([
    mkGoal(1, `${mission.title} 완료`, { desc: mission.description || '' }),
    ...(planData?.riskNote ? [mkGoal(2, '리스크 항목 해소 및 검증')] : []),
  ]);
  const [newGoalText, setNewGoalText] = useStateDash('');

  // attachment draft: only one form open at a time
  const [attachDraft, setAttachDraft] = useStateDash({ goalId: null, type: null, url: '', label: '', lang: 'typescript', code: '', name: '' });

  const defaultCats = mission.agents.some(a => a === 'design') ? ['디자인'] :
                      mission.agents.some(a => a === 'qa')     ? ['QA']    :
                      mission.agents.some(a => a === 'code')   ? ['개발']  : ['기획'];
  const [categories,    setCategories]    = useStateDash(defaultCats);
  const [collaborators, setCollaborators] = useStateDash(
    (planData?.participants || []).filter(id => id !== (mission.owner || 'ys'))
      .map(id => ({ id, role: (TEAM.find(t => t.id === id) || {}).role || '' }))
  );
  const [activeAgents, setActiveAgents] = useStateDash([...mission.agents]);

  const updateGoal = (id, patch) => setGoals(prev => prev.map(g => g.id === id ? { ...g, ...patch } : g));
  const addGoal = () => {
    if (!newGoalText.trim()) return;
    setGoals(prev => [...prev, mkGoal(Date.now(), newGoalText.trim())]);
    setNewGoalText('');
  };
  const addStep = () => {
    if (!newStepText.trim()) return;
    setSteps(prev => [...prev, { id: `s${Date.now()}`, label: newStepText.trim(), agent: activeAgents[0] || 'spec', status: 'pending', detail: '' }]);
    setNewStepText('');
  };

  const toggleCategory     = (cat)  => setCategories(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);
  const toggleCollaborator = (id)   => setCollaborators(prev =>
    prev.find(c => c.id === id) ? prev.filter(c => c.id !== id) : [...prev, { id, role: (TEAM.find(t => t.id === id) || {}).role || '' }]
  );
  const toggleAgent = (kind) => setActiveAgents(prev => prev.includes(kind) ? prev.filter(k => k !== kind) : [...prev, kind]);

  const startAddAttach  = (goalId, type) => setAttachDraft({ goalId, type, url: '', label: '', lang: 'typescript', code: '', name: '' });
  const cancelAddAttach = () => setAttachDraft({ goalId: null, type: null, url: '', label: '', lang: 'typescript', code: '', name: '' });
  const confirmAddAttach = () => {
    const { goalId, type, url, label, lang, code, name } = attachDraft;
    if (!goalId) return;
    if (type === 'link' && !url.trim()) return;
    if (type === 'code' && !code.trim()) return;
    if (type === 'image' && !name.trim()) return;
    const att = type === 'link'
      ? { id: Date.now(), type: 'link', url: url.trim(), label: label.trim() || url.trim() }
      : type === 'code'
        ? { id: Date.now(), type: 'code', lang, code: code.trim() }
        : { id: Date.now(), type: 'image', name: name.trim() };
    updateGoal(goalId, { attachments: [...(goals.find(g => g.id === goalId)?.attachments || []), att] });
    cancelAddAttach();
  };
  const removeAttachment = (goalId, attId) =>
    updateGoal(goalId, { attachments: (goals.find(g => g.id === goalId)?.attachments || []).filter(a => a.id !== attId) });

  const SECTION  = { fontSize: 10, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 };
  const statusBg = { wait: 'var(--bg-subtle)', progress: 'var(--info-soft)', done: 'var(--success-soft)', block: 'var(--danger-soft)' };
  const statusFg = { wait: 'var(--fg)', progress: 'var(--info)', done: 'var(--success)', block: 'var(--danger)' };

  const donePct = steps.length ? Math.round((steps.filter(s => s.status === 'done').length / steps.length) * 100) : 0;

  const TABS = [
    { id: 'overview',      label: '개요',         icon: 'file' },
    { id: 'goals',         label: '목표 & 분류',  icon: 'list' },
    { id: 'collaborators', label: '작업자',        icon: 'users' },
    { id: 'agents',        label: '에이전트',     icon: 'sparkles' },
    { id: 'steps',         label: '진행 단계',    icon: 'activity' },
  ];

  // Mini doc block renderer for source context preview
  const renderDocBlock = (block) => {
    if (!block) return null;
    const baseText = { fontSize: 12.5, lineHeight: 1.65, marginBottom: 5 };
    switch (block.type) {
      case 'h1': return <div style={{...baseText, fontSize: 14, fontWeight: 700, color: 'var(--fg)'}}>{block.text}</div>;
      case 'h2': return <div style={{...baseText, fontWeight: 600, color: 'var(--fg-muted)'}}>{block.text}</div>;
      case 'todo': return (
        <div style={{display: 'flex', gap: 8, ...baseText}}>
          <span style={{width: 13, height: 13, borderRadius: 3, border: '1.5px solid var(--border)', flexShrink: 0, marginTop: 3, display: 'inline-block'}}/>
          <span style={{color: 'var(--fg)'}}>{block.text}</span>
        </div>
      );
      case 'bullet': return (
        <div style={{display: 'flex', gap: 8, ...baseText}}>
          <span style={{color: 'var(--fg-muted)', flexShrink: 0}}>•</span>
          <span style={{color: 'var(--fg)'}}>{block.text}</span>
        </div>
      );
      case 'p': return <p style={{...baseText, color: 'var(--fg)'}}>{block.text}</p>;
      case 'callout': return (
        <div style={{display: 'flex', gap: 10, padding: '8px 10px', borderRadius: 7, marginBottom: 6,
          background: block.tone === 'primary' ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
          border: '1px solid var(--border)'}}>
          <span style={{fontSize: 14, flexShrink: 0}}>{block.icon}</span>
          <div style={{fontSize: 12, lineHeight: 1.65, color: 'var(--fg)'}}>{block.text}</div>
        </div>
      );
      default: return null;
    }
  };

  // Attachment display card
  const AttachCard = ({ att, goalId }) => (
    <div style={{
      display: att.type === 'code' ? 'block' : 'flex', gap: 8, alignItems: 'center',
      background: 'var(--bg-elev-2)', borderRadius: 7, border: '1px solid var(--border)',
      overflow: 'hidden', marginBottom: 5,
    }}>
      {att.type === 'link' && (
        <div style={{display: 'flex', gap: 8, alignItems: 'center', padding: '6px 10px', flex: 1}}>
          <span style={{fontSize: 13}}>🔗</span>
          <span style={{fontSize: 12, color: 'var(--primary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{att.label || att.url}</span>
          <button onClick={() => removeAttachment(goalId, att.id)} className="icon-btn" style={{flexShrink: 0}}><Icon name="x" size={10}/></button>
        </div>
      )}
      {att.type === 'code' && (
        <>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 10px', borderBottom: '1px solid var(--border)', background: 'var(--bg-inset)'}}>
            <span className="mono" style={{fontSize: 10, color: 'var(--fg-subtle)', background: 'var(--bg-elev-2)', padding: '1px 6px', borderRadius: 3, border: '1px solid var(--border)'}}>{att.lang}</span>
            <button onClick={() => removeAttachment(goalId, att.id)} className="icon-btn"><Icon name="x" size={10}/></button>
          </div>
          <pre className="mono" style={{fontSize: 11.5, margin: 0, padding: '9px 12px', overflow: 'auto', maxHeight: 90, color: 'var(--fg)', lineHeight: 1.55}}>{att.code}</pre>
        </>
      )}
      {att.type === 'image' && (
        <div style={{display: 'flex', gap: 8, alignItems: 'center', padding: '6px 10px', flex: 1}}>
          <span style={{fontSize: 13}}>🖼</span>
          <span style={{fontSize: 12, color: 'var(--fg)', flex: 1}}>{att.name}</span>
          <button onClick={() => removeAttachment(goalId, att.id)} className="icon-btn" style={{flexShrink: 0}}><Icon name="x" size={10}/></button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
        zIndex: 200, backdropFilter: 'blur(3px)',
      }}/>

      {/* Modal */}
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 'min(960px, 94vw)', height: '88vh',
        background: 'var(--bg-elev-1)', border: '1px solid var(--border)',
        borderRadius: 16, boxShadow: '0 28px 80px rgba(0,0,0,0.45)',
        zIndex: 201, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* Header */}
        <div className="h-stack between" style={{padding: '13px 18px', borderBottom: '1px solid var(--border)', flexShrink: 0}}>
          <div className="h-stack gap-2" style={{flexWrap: 'wrap', rowGap: 4}}>
            <span className="mono" style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{mission.id}</span>
            <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[STATUS_TONE[status]]}}>
              <span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[STATUS_TONE[status]],flexShrink:0}}/>
              {STATUS_LABEL[status]}
            </span>
            <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>· {mission.due}</span>
            {mission.srcDocTitle && (
              <span style={{fontSize: 11, color: 'var(--fg-subtle)', display: 'inline-flex', alignItems: 'center', gap: 3}}>
                · {mission.srcDocEmoji} <span style={{color: 'var(--primary-soft-fg)', fontWeight: 500}}>{mission.srcDocTitle.split(' · ')[0]}</span>
              </span>
            )}
          </div>
          <div className="h-stack gap-2">
            <Button variant="secondary" size="sm" icon="play" onClick={() => { onClose(); onOpenWorkspace?.(); }}>
              워크스페이스 열기
            </Button>
            <Button size="sm">저장</Button>
            <button className="icon-btn" onClick={onClose}><Icon name="x" size={14}/></button>
          </div>
        </div>

        {/* Body: left nav + right content */}
        <div style={{flex: 1, display: 'grid', gridTemplateColumns: '220px 1fr', minHeight: 0, overflow: 'hidden'}}>

          {/* Left nav */}
          <div style={{borderRight: '1px solid var(--border)', overflowY: 'auto', display: 'flex', flexDirection: 'column', background: 'var(--bg)'}}>
            {/* Title + assignee + progress */}
            <div style={{padding: '14px 16px', borderBottom: '1px solid var(--border)'}}>
              <div style={{fontSize: 13.5, fontWeight: 700, lineHeight: 1.35, marginBottom: 10}}>{title}</div>
              {/* Assignee quick preview */}
              {(() => {
                const member = TEAM.find(t => t.id === assignee);
                return member ? (
                  <div className="h-stack gap-2" style={{marginBottom: 10, padding: '6px 8px', borderRadius: 7, background: 'var(--primary-soft)', border: '1px solid var(--primary)'}}>
                    <Avatar initials={member.initials} color={member.color} size={18}/>
                    <div style={{flex: 1, minWidth: 0}}>
                      <div style={{fontSize: 11.5, fontWeight: 600, color: 'var(--primary-soft-fg)'}}>{member.name}</div>
                      <div style={{fontSize: 10, color: 'var(--fg-subtle)'}}>{member.role} · 담당자</div>
                    </div>
                  </div>
                ) : null;
              })()}
              <div style={{...SECTION, marginBottom: 5}}>진행률</div>
              <div style={{height: 4, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden', marginBottom: 4}}>
                <div style={{height: '100%', width: `${donePct}%`, background: 'var(--primary)', borderRadius: 999, transition: 'width 200ms'}}/>
              </div>
              <span className="mono" style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>
                {steps.filter(s => s.status === 'done').length}/{steps.length} · {donePct}%
              </span>
            </div>

            {/* Tab items */}
            <div style={{padding: '8px 8px'}}>
              {TABS.map(t => (
                <div key={t.id} onClick={() => setTab(t.id)} style={{
                  display: 'flex', alignItems: 'center', gap: 9, padding: '9px 10px',
                  borderRadius: 6, cursor: 'pointer', marginBottom: 1,
                  background: tab === t.id ? 'var(--primary-soft)' : 'transparent',
                  color: tab === t.id ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                  fontWeight: tab === t.id ? 600 : 400, fontSize: 13,
                  transition: 'background 100ms var(--ease)',
                }}>
                  <Icon name={t.icon} size={14} color={tab === t.id ? 'var(--primary)' : 'var(--fg-subtle)'}/>
                  {t.label}
                </div>
              ))}
            </div>
          </div>

          {/* Right content */}
          <div style={{overflowY: 'auto', padding: '22px 26px'}}>

            {/* ── 개요 ── */}
            {tab === 'overview' && (
              <div>
                <div style={{...SECTION, marginBottom: 16}}>미션 개요</div>

                <div style={{marginBottom: 18}}>
                  <div style={{...SECTION, marginBottom: 7}}>제목</div>
                  <input value={title} onChange={e => setTitle(e.target.value)} style={{
                    width: '100%', fontSize: 18, fontWeight: 700,
                    background: 'transparent', border: 'none', outline: 'none',
                    borderBottom: '1.5px solid var(--border)', padding: '4px 0',
                    color: 'var(--fg)', fontFamily: 'inherit', boxSizing: 'border-box',
                    transition: 'border-color 120ms',
                  }}
                    onFocus={e => { e.target.style.borderBottomColor = 'var(--primary)'; }}
                    onBlur={e => { e.target.style.borderBottomColor = 'var(--border)'; }}
                  />
                </div>

                <div style={{marginBottom: 20}}>
                  <div style={{...SECTION, marginBottom: 7}}>설명</div>
                  <textarea value={desc} onChange={e => setDesc(e.target.value)}
                    placeholder="미션 설명을 작성하세요..." rows={3} style={{
                      width: '100%', background: 'var(--bg-inset)', border: '1px solid var(--border)',
                      borderRadius: 8, padding: '10px 12px', fontSize: 13, color: 'var(--fg)',
                      fontFamily: 'inherit', lineHeight: 1.65, resize: 'none', outline: 'none', boxSizing: 'border-box',
                    }}/>
                </div>

                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20}}>
                  <div>
                    <div style={{...SECTION, marginBottom: 8}}>상태</div>
                    <div className="h-stack gap-1" style={{flexWrap: 'wrap'}}>
                      {['wait', 'progress', 'done', 'block'].map(s => (
                        <button key={s} onClick={() => setStatus(s)} style={{
                          height: 26, padding: '0 10px', borderRadius: 999,
                          border: `1px solid ${status === s ? 'transparent' : 'var(--border)'}`,
                          background: status === s ? statusBg[s] : 'transparent',
                          color: status === s ? statusFg[s] : 'var(--fg-muted)',
                          fontSize: 11.5, fontWeight: status === s ? 600 : 400,
                          cursor: 'pointer', fontFamily: 'inherit', transition: 'all 120ms',
                        }}>{STATUS_LABEL[s]}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div style={{...SECTION, marginBottom: 8}}>우선순위</div>
                    <div className="h-stack gap-2">
                      {['low', 'normal', 'high'].map(p => (
                        <button key={p} onClick={() => setPriority(p)} style={{
                          height: 26, padding: '0 10px', borderRadius: 999,
                          border: `1px solid ${priority === p ? 'transparent' : 'var(--border)'}`,
                          background: priority === p ? (p === 'high' ? 'var(--warn-soft)' : 'var(--bg-subtle)') : 'transparent',
                          color: priority === p ? (p === 'high' ? 'var(--warn)' : 'var(--fg)') : 'var(--fg-muted)',
                          fontSize: 11.5, fontWeight: priority === p ? 600 : 400,
                          cursor: 'pointer', fontFamily: 'inherit', transition: 'all 120ms',
                        }}>{p === 'high' && '! '}{PRIORITY_LABEL[p]}</button>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{marginBottom: 20}}>
                  <div style={{...SECTION, marginBottom: 7}}>마감일</div>
                  <div style={{fontSize: 14, fontWeight: 500}}>{mission.due}</div>
                </div>

                {/* Source doc section */}
                {mission.srcContext && mission.srcContext.length > 0 && (
                  <div style={{marginBottom: 22}}>
                    <div style={{...SECTION, marginBottom: 10}}>출처 문서</div>
                    <div style={{borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)'}}>
                      <div style={{
                        padding: '9px 14px', background: 'var(--bg-elev-2)',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex', gap: 8, alignItems: 'center',
                      }}>
                        <span style={{fontSize: 16}}>{mission.srcDocEmoji}</span>
                        <span style={{fontSize: 12.5, fontWeight: 600, color: 'var(--fg)', flex: 1}}>{mission.srcDocTitle}</span>
                        <span style={{
                          fontSize: 10.5, color: 'var(--primary-soft-fg)', fontWeight: 600,
                          background: 'var(--primary-soft)', padding: '2px 8px', borderRadius: 999,
                        }}>출처</span>
                      </div>
                      <div style={{padding: '14px 16px', background: 'var(--bg-inset)'}}>
                        {mission.srcContext.map((block, i) => (
                          <div key={i}>{renderDocBlock(block)}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {planData?.riskNote && (
                  <div>
                    <div style={{...SECTION, marginBottom: 8}}>계획 노트</div>
                    <div style={{
                      padding: '10px 14px', background: 'rgba(227,165,58,0.07)',
                      border: '1px solid rgba(227,165,58,0.22)', borderRadius: 8,
                      display: 'flex', gap: 8, alignItems: 'flex-start',
                    }}>
                      <Icon name="alert-triangle" size={13} color="var(--warn)"/>
                      <span style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55}}>{planData.riskNote}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── 목표 및 분류 ── */}
            {tab === 'goals' && (
              <div>
                {/* Categories */}
                <div style={{marginBottom: 22}}>
                  <div style={{...SECTION, marginBottom: 10}}>작업 분류</div>
                  <div style={{display: 'flex', flexWrap: 'wrap', gap: 7}}>
                    {CATEGORIES_ALL.map(cat => {
                      const on = categories.includes(cat);
                      return (
                        <button key={cat} onClick={() => toggleCategory(cat)} style={{
                          height: 28, padding: '0 13px', borderRadius: 999,
                          border: `1px solid ${on ? 'var(--primary)' : 'var(--border)'}`,
                          background: on ? 'var(--primary-soft)' : 'transparent',
                          color: on ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                          fontSize: 12.5, fontWeight: on ? 600 : 400,
                          cursor: 'pointer', fontFamily: 'inherit', transition: 'all 120ms',
                        }}>{on && '✓ '}{cat}</button>
                      );
                    })}
                  </div>
                </div>

                <div style={{height: 1, background: 'var(--border)', marginBottom: 22}}/>

                {/* Goals with descriptions and attachments */}
                <div>
                  <div className="h-stack between" style={{marginBottom: 12}}>
                    <div style={{...SECTION}}>스텝 별 목표</div>
                    <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{goals.length}개</span>
                  </div>

                  <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                    {goals.map(g => (
                      <div key={g.id} style={{
                        borderRadius: 10,
                        border: `1px solid ${g.expanded ? 'var(--primary)' : 'var(--border)'}`,
                        background: g.expanded ? 'var(--bg-elev-2)' : 'transparent',
                        overflow: 'hidden', transition: 'all 120ms var(--ease)',
                      }}>
                        {/* Goal header */}
                        <div className="h-stack gap-2" style={{padding: '10px 12px'}}>
                          <span style={{color: 'var(--primary)', fontSize: 18, lineHeight: 1, flexShrink: 0, marginTop: -1}}>·</span>
                          {g.editing ? (
                            <input autoFocus value={g.text}
                              onChange={e => updateGoal(g.id, { text: e.target.value })}
                              onBlur={() => updateGoal(g.id, { editing: false })}
                              onKeyDown={e => e.key === 'Enter' && updateGoal(g.id, { editing: false })}
                              style={{flex: 1, fontSize: 13.5, background: 'transparent', border: 'none', outline: 'none',
                                borderBottom: '1.5px solid var(--primary)', color: 'var(--fg)', fontFamily: 'inherit', padding: '2px 0'}}
                            />
                          ) : (
                            <span onClick={() => updateGoal(g.id, { editing: true })}
                              style={{flex: 1, fontSize: 13.5, cursor: 'text', color: 'var(--fg)', lineHeight: 1.5}}>
                              {g.text}
                            </span>
                          )}
                          {g.attachments && g.attachments.length > 0 && (
                            <span style={{fontSize: 10.5, color: 'var(--fg-subtle)', flexShrink: 0}}>
                              📎 {g.attachments.length}
                            </span>
                          )}
                          <button onClick={() => updateGoal(g.id, { expanded: !g.expanded })} style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0,
                            height: 22, padding: '0 8px', borderRadius: 4,
                            border: `1px solid ${g.expanded ? 'var(--primary)' : 'var(--border)'}`,
                            background: g.expanded ? 'var(--primary-soft)' : 'transparent',
                            color: g.expanded ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                            fontSize: 10.5, cursor: 'pointer', fontFamily: 'inherit',
                          }}>{g.expanded ? '접기' : '상세'}</button>
                          <button onClick={() => updateGoal(g.id, { showAI: !g.showAI })} style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0,
                            height: 22, padding: '0 7px', borderRadius: 4,
                            border: `1px solid ${g.showAI ? 'var(--primary)' : 'var(--border)'}`,
                            background: g.showAI ? 'var(--primary-soft)' : 'transparent',
                            color: g.showAI ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                            fontSize: 10.5, fontWeight: g.aiInstr ? 600 : 400,
                            cursor: 'pointer', fontFamily: 'inherit',
                          }}>
                            <Icon name="sparkles" size={10}/>
                            AI
                            {g.aiInstr && <span style={{width: 5, height: 5, borderRadius: '50%', background: 'var(--primary)', display: 'block'}}/>}
                          </button>
                          <button onClick={() => setGoals(prev => prev.filter(x => x.id !== g.id))} style={{
                            width: 20, height: 20, borderRadius: 4, flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--fg-subtle)',
                          }}>
                            <Icon name="x" size={10}/>
                          </button>
                        </div>

                        {/* Expanded body: description + attachments + AI */}
                        {(g.expanded || g.showAI) && (
                          <div style={{borderTop: '1px solid var(--border)', padding: '14px 16px', background: 'var(--bg-inset)'}}>

                            {g.expanded && (
                              <>
                                {/* Description */}
                                <div style={{marginBottom: 16}}>
                                  <div style={{...SECTION, marginBottom: 6}}>상세 설명</div>
                                  <textarea value={g.desc} onChange={e => updateGoal(g.id, { desc: e.target.value })}
                                    placeholder="목표 달성 기준, 접근 방법, 주의 사항 등을 작성하세요..."
                                    rows={3}
                                    style={{
                                      width: '100%', background: 'var(--bg-elev-2)',
                                      border: '1px solid var(--border)', borderRadius: 8,
                                      padding: '9px 12px', fontSize: 12.5, color: 'var(--fg)',
                                      fontFamily: 'inherit', resize: 'vertical', outline: 'none',
                                      lineHeight: 1.65, boxSizing: 'border-box', transition: 'border-color 120ms',
                                    }}
                                    onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
                                    onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
                                  />
                                </div>

                                {/* Attachments */}
                                <div style={{marginBottom: 4}}>
                                  <div style={{...SECTION, marginBottom: 8}}>첨부</div>
                                  {g.attachments && g.attachments.length > 0 && (
                                    <div style={{marginBottom: 8}}>
                                      {g.attachments.map(att => <AttachCard key={att.id} att={att} goalId={g.id}/>)}
                                    </div>
                                  )}

                                  {/* Inline add form */}
                                  {attachDraft.goalId === g.id && attachDraft.type && (
                                    <div style={{
                                      padding: '12px 14px', marginBottom: 10,
                                      background: 'var(--bg-elev-2)', borderRadius: 9,
                                      border: '1.5px solid var(--primary)',
                                    }}>
                                      {attachDraft.type === 'link' && (
                                        <>
                                          <div style={{...SECTION, marginBottom: 8}}>🔗 링크 추가</div>
                                          <input value={attachDraft.url}
                                            onChange={e => setAttachDraft(p => ({...p, url: e.target.value}))}
                                            placeholder="https://..."
                                            style={{width: '100%', background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', fontSize: 12.5, color: 'var(--fg)', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', marginBottom: 6}}
                                          />
                                          <input value={attachDraft.label}
                                            onChange={e => setAttachDraft(p => ({...p, label: e.target.value}))}
                                            placeholder="이름 (선택)"
                                            style={{width: '100%', background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', fontSize: 12.5, color: 'var(--fg)', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box'}}
                                          />
                                        </>
                                      )}
                                      {attachDraft.type === 'code' && (
                                        <>
                                          <div style={{display: 'flex', alignItems: 'center', marginBottom: 8}}>
                                            <div style={{...SECTION, flex: 1}}>💻 코드 추가</div>
                                            <select value={attachDraft.lang}
                                              onChange={e => setAttachDraft(p => ({...p, lang: e.target.value}))}
                                              style={{height: 24, padding: '0 7px', borderRadius: 5, fontSize: 11.5, background: 'var(--bg-inset)', border: '1px solid var(--border)', color: 'var(--fg)', fontFamily: 'inherit', outline: 'none'}}
                                            >
                                              {['typescript','javascript','python','kotlin','swift','sql','bash','json'].map(l => (
                                                <option key={l} value={l}>{l}</option>
                                              ))}
                                            </select>
                                          </div>
                                          <textarea value={attachDraft.code}
                                            onChange={e => setAttachDraft(p => ({...p, code: e.target.value}))}
                                            placeholder="코드를 입력하세요..."
                                            rows={4}
                                            style={{width: '100%', background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 10px', fontSize: 12, color: 'var(--fg)', fontFamily: 'var(--font-mono, monospace)', resize: 'vertical', outline: 'none', boxSizing: 'border-box', lineHeight: 1.6}}
                                          />
                                        </>
                                      )}
                                      {attachDraft.type === 'image' && (
                                        <>
                                          <div style={{...SECTION, marginBottom: 8}}>🖼 이미지 추가</div>
                                          <div style={{
                                            padding: '18px', border: '2px dashed var(--border)', borderRadius: 8,
                                            textAlign: 'center', color: 'var(--fg-subtle)', fontSize: 12.5,
                                            background: 'var(--bg-inset)', marginBottom: 8, cursor: 'pointer',
                                          }}>
                                            클릭하여 이미지 선택 또는 드래그 앤 드롭
                                          </div>
                                          <input value={attachDraft.name}
                                            onChange={e => setAttachDraft(p => ({...p, name: e.target.value}))}
                                            placeholder="이미지 이름"
                                            style={{width: '100%', background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px', fontSize: 12.5, color: 'var(--fg)', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box'}}
                                          />
                                        </>
                                      )}
                                      <div className="h-stack gap-2" style={{marginTop: 10, justifyContent: 'flex-end'}}>
                                        <button onClick={cancelAddAttach} style={{fontSize: 12, background: 'none', border: 'none', color: 'var(--fg-muted)', cursor: 'pointer', fontFamily: 'inherit'}}>취소</button>
                                        <Button size="sm" onClick={confirmAddAttach}>추가</Button>
                                      </div>
                                    </div>
                                  )}

                                  {/* Add buttons */}
                                  {attachDraft.goalId !== g.id && (
                                    <div className="h-stack gap-2" style={{flexWrap: 'wrap'}}>
                                      {[{type:'link',label:'🔗 링크'},{type:'code',label:'💻 코드'},{type:'image',label:'🖼 이미지'}].map(({type, label}) => (
                                        <button key={type} onClick={() => startAddAttach(g.id, type)} style={{
                                          height: 26, padding: '0 10px', borderRadius: 6,
                                          border: '1px solid var(--border)', background: 'var(--bg-elev-2)',
                                          color: 'var(--fg-muted)', fontSize: 11.5,
                                          cursor: 'pointer', fontFamily: 'inherit', transition: 'all 120ms var(--ease)',
                                        }}
                                          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary-soft-fg)'; }}
                                          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--fg-muted)'; }}
                                        >{label}</button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </>
                            )}

                            {/* AI instruction */}
                            {g.showAI && (
                              <div style={g.expanded ? {borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 10} : {}}>
                                <div style={{fontSize: 10.5, color: 'var(--primary)', fontWeight: 600, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4}}>
                                  <Icon name="sparkles" size={10} color="var(--primary)"/>
                                  AI 에이전트에게 구체적 지시
                                </div>
                                <textarea value={g.aiInstr} onChange={e => updateGoal(g.id, { aiInstr: e.target.value })}
                                  placeholder={`예: "${(AGENTS[mission.agents[0]] || {}).name || 'Spec'} Agent에게 이 목표를 달성하기 위한 접근 방법을 지시하세요."`}
                                  rows={3}
                                  style={{width: '100%', background: 'var(--bg-elev-2)', border: '1.5px solid var(--primary)', borderRadius: 8, padding: '9px 12px', fontSize: 12.5, color: 'var(--fg)', fontFamily: 'inherit', resize: 'none', outline: 'none', lineHeight: 1.65, boxSizing: 'border-box'}}
                                />
                                <div className="h-stack between" style={{marginTop: 7}}>
                                  <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{g.aiInstr ? `${g.aiInstr.length}자` : ''}</span>
                                  <div className="h-stack gap-2">
                                    <button onClick={() => updateGoal(g.id, { showAI: false })} style={{fontSize: 11.5, background: 'none', border: 'none', color: 'var(--fg-muted)', cursor: 'pointer', fontFamily: 'inherit'}}>취소</button>
                                    <Button size="sm" icon="sparkles" onClick={() => updateGoal(g.id, { showAI: false })}>지시 반영</Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Add goal input */}
                    <div className="h-stack gap-2" style={{padding: '8px 10px', borderRadius: 8, border: '1px dashed var(--border)', marginTop: 4}}>
                      <Icon name="plus" size={12} color="var(--fg-subtle)"/>
                      <input value={newGoalText} onChange={e => setNewGoalText(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addGoal()}
                        placeholder="목표 추가..."
                        style={{flex: 1, background: 'transparent', border: 'none', outline: 'none', fontSize: 13.5, color: 'var(--fg)', fontFamily: 'inherit'}}
                      />
                      {newGoalText && (
                        <button onClick={addGoal} style={{fontSize: 11.5, background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 5, padding: '3px 10px', cursor: 'pointer', flexShrink: 0}}>추가</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── 작업자 & 공동 참여자 ── */}
            {tab === 'collaborators' && (
              <div>
                {/* 담당자 (작업자) */}
                <div style={{marginBottom: 24}}>
                  <div style={{...SECTION, marginBottom: 12}}>작업자 (담당자)</div>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                    {TEAM.map(t => {
                      const isAssignee = assignee === t.id;
                      return (
                        <div key={t.id} className="h-stack gap-3" onClick={() => setAssignee(t.id)} style={{
                          padding: '12px 14px', borderRadius: 10, cursor: 'pointer',
                          background: isAssignee ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
                          border: `1px solid ${isAssignee ? 'var(--primary)' : 'var(--border)'}`,
                          transition: 'all 120ms var(--ease)',
                        }}>
                          <Avatar initials={t.initials} color={t.color} size={34}/>
                          <div style={{flex: 1, minWidth: 0}}>
                            <div style={{fontSize: 13.5, fontWeight: 600, color: isAssignee ? 'var(--primary-soft-fg)' : 'var(--fg)'}}>{t.name}</div>
                            <div style={{fontSize: 12, color: 'var(--fg-subtle)'}}>{t.role}</div>
                          </div>
                          {isAssignee ? (
                            <div style={{display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 999, background: 'var(--primary)', color: '#fff', fontSize: 11.5, fontWeight: 600, flexShrink: 0}}>
                              <Icon name="check" size={11} color="#fff"/>담당자
                            </div>
                          ) : (
                            <span style={{fontSize: 11.5, color: 'var(--fg-subtle)', flexShrink: 0}}>선택</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{height: 1, background: 'var(--border)', marginBottom: 20}}/>

                {/* 공동 참여자 */}
                <div>
                  <div style={{...SECTION, marginBottom: 12}}>공동 참여자</div>
                  {collaborators.length > 0 && (
                    <div style={{marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 6}}>
                      {collaborators.map(collab => {
                        const member = TEAM.find(t => t.id === collab.id);
                        if (!member) return null;
                        return (
                          <div key={collab.id} className="h-stack gap-3" style={{padding: '12px 14px', background: 'var(--bg-elev-2)', borderRadius: 10, border: '1px solid var(--border)'}}>
                            <Avatar initials={member.initials} color={member.color} size={34}/>
                            <div style={{flex: 1, minWidth: 0}}>
                              <div style={{fontSize: 13.5, fontWeight: 600}}>{member.name}</div>
                              <div style={{fontSize: 12, color: 'var(--fg-subtle)'}}>{member.role}</div>
                            </div>
                            <select value={collab.role || member.role}
                              onChange={e => setCollaborators(prev => prev.map(c => c.id === collab.id ? {...c, role: e.target.value} : c))}
                              style={{height: 26, padding: '0 8px', borderRadius: 6, fontSize: 12, background: 'var(--bg-inset)', border: '1px solid var(--border)', color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer', outline: 'none'}}
                            >
                              {['PM', 'Design', 'Backend', 'iOS', 'QA', '관찰자'].map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                            <button onClick={() => setCollaborators(prev => prev.filter(c => c.id !== collab.id))} className="icon-btn">
                              <Icon name="x" size={13}/>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div>
                    <div style={{...SECTION, marginBottom: 10}}>팀원 추가</div>
                    <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                      {TEAM.filter(t => !collaborators.find(c => c.id === t.id)).map(t => (
                        <div key={t.id} className="h-stack gap-3" style={{padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', transition: 'background 100ms var(--ease)'}}
                          onClick={() => toggleCollaborator(t.id)}
                          onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-elev-2)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                        >
                          <Avatar initials={t.initials} color={t.color} size={28}/>
                          <div style={{flex: 1}}>
                            <div style={{fontSize: 13, fontWeight: 500}}>{t.name}</div>
                            <div style={{fontSize: 11.5, color: 'var(--fg-subtle)'}}>{t.role}</div>
                          </div>
                          <Icon name="plus" size={14} color="var(--fg-subtle)"/>
                        </div>
                      ))}
                      {TEAM.filter(t => !collaborators.find(c => c.id === t.id)).length === 0 && (
                        <div style={{padding: '20px', textAlign: 'center', fontSize: 13, color: 'var(--fg-subtle)'}}>모든 팀원이 추가되었습니다</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── 에이전트 ── */}
            {tab === 'agents' && (
              <div>
                <div style={{...SECTION, marginBottom: 14}}>에이전트 할당</div>
                <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                  {ALL_AGENT_KINDS.map(kind => {
                    const on  = activeAgents.includes(kind);
                    const ag  = AGENTS[kind] || {};
                    const col = ag.color || 'var(--fg-subtle)';
                    return (
                      <div key={kind} style={{
                        padding: '14px 16px', borderRadius: 10,
                        border: `1px solid ${on ? col + '44' : 'var(--border)'}`,
                        background: on ? col + '0d' : 'var(--bg-elev-2)',
                        transition: 'all 120ms var(--ease)',
                      }}>
                        <div className="h-stack gap-3">
                          <AgentAvatar kind={kind} size={36}/>
                          <div style={{flex: 1}}>
                            <div style={{fontSize: 13.5, fontWeight: on ? 700 : 500, color: on ? col : 'var(--fg)'}}>
                              {ag.name} Agent
                            </div>
                            <div style={{fontSize: 12, color: 'var(--fg-muted)', marginTop: 2}}>
                              {AGENT_DESC[kind] || ''}
                            </div>
                          </div>
                          <button onClick={() => toggleAgent(kind)} style={{
                            height: 28, padding: '0 13px', borderRadius: 999, flexShrink: 0,
                            border: `1px solid ${on ? col : 'var(--border)'}`,
                            background: on ? col : 'transparent',
                            color: on ? '#fff' : 'var(--fg-muted)',
                            fontSize: 12, fontWeight: on ? 600 : 400,
                            cursor: 'pointer', fontFamily: 'inherit',
                          }}>
                            {on ? '✓ 할당됨' : '할당'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── 진행 단계 ── */}
            {tab === 'steps' && (
              <div>
                <div style={{...SECTION, marginBottom: 14}}>진행 단계</div>
                <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                  {steps.map((s, i) => {
                    const isActive = s.status === 'active';
                    const isDone   = s.status === 'done';
                    const agCol    = (AGENTS[s.agent] || {}).color || 'var(--fg-subtle)';
                    return (
                      <div key={s.id} style={{
                        padding: '12px 14px', borderRadius: 8,
                        background: isDone ? 'rgba(59,179,113,0.06)' : isActive ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
                        border: `1px solid ${isDone ? 'rgba(59,179,113,0.22)' : isActive ? 'var(--primary)' : 'var(--border)'}`,
                      }}>
                        <div className="h-stack gap-3">
                          <div style={{
                            width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--bg-inset)',
                            border: `1.5px solid ${isDone ? 'var(--success)' : isActive ? 'var(--primary)' : 'var(--border-strong)'}`,
                          }}>
                            {isDone
                              ? <Icon name="check" size={10} color="white"/>
                              : <span style={{fontSize: 10, fontWeight: 700, color: isActive ? 'white' : 'var(--fg-subtle)'}}>{i + 1}</span>}
                          </div>
                          <div style={{flex: 1, minWidth: 0}}>
                            <div style={{fontSize: 13.5, fontWeight: 600}}>{s.label}</div>
                            <div className="h-stack gap-1" style={{marginTop: 3}}>
                              <AgentAvatar kind={s.agent} size={12}/>
                              <span style={{fontSize: 11, color: agCol}}>{(AGENTS[s.agent] || {}).name}</span>
                              {s.detail && <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>· {s.detail}</span>}
                            </div>
                          </div>
                          {isDone   && <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--success)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--success)',flexShrink:0}}/>완료</span>}
                          {isActive && <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:'var(--info)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--info)',flexShrink:0}}/>진행 중</span>}
                          {s.status === 'pending' && <span style={{fontSize:11,color:'var(--fg-subtle)'}}>대기</span>}
                        </div>
                      </div>
                    );
                  })}

                  {/* Add step */}
                  <div className="h-stack gap-2" style={{
                    padding: '9px 12px', borderRadius: 8, border: '1px dashed var(--border)', marginTop: 4,
                  }}>
                    <Icon name="plus" size={12} color="var(--fg-subtle)"/>
                    <input value={newStepText} onChange={e => setNewStepText(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && addStep()}
                      placeholder="단계 추가..."
                      style={{
                        flex: 1, background: 'transparent', border: 'none', outline: 'none',
                        fontSize: 13.5, color: 'var(--fg)', fontFamily: 'inherit',
                      }}
                    />
                    {newStepText && (
                      <button onClick={addStep} style={{fontSize: 11.5, background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 5, padding: '3px 10px', cursor: 'pointer', flexShrink: 0}}>추가</button>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </>
  );
};

// ── Dashboard wrapper ─────────────────────────────────────────────

const Dashboard = ({ variant = 'summary', onNewMission, onCollaborate }) => {
  return <DashboardNotion onNewMission={onNewMission} onCollaborate={onCollaborate}/>;
};

Object.assign(window, { Dashboard, MISSIONS, TEAM, STATUS_LABEL, STATUS_TONE, MissionRow, StatCard, MISSION_PLAN_DATA });

// ── Plans ─────────────────────────────────────────────────────────

const PLAN_CATEGORIES = ['기획', '회의록', '로드맵', '기술문서', '기타'];

const PLAN_STATUS_MAP  = { draft: '초안', review: '검토중', done: '완료', shared: '공유됨' };
const PLAN_STATUS_TONE = { draft: 'neutral', review: 'info', done: 'success', shared: 'warn' };

const CAT_COLORS = {
  '기획':    '#8E97E8',
  '회의록':  '#D070BC',
  '로드맵':  '#3BB371',
  '기술문서':'#E3A53A',
  '기타':    '#8E9BB3',
};

const AI_QUICK_ACTIONS = [
  { id: 'summarize', label: '핵심 요약',  prompt: '이 문서의 핵심 내용을 3줄 이내로 요약해줘' },
  { id: 'structure', label: '구조화',     prompt: '이 내용을 헤더와 항목이 있는 구조화된 문서로 정리해줘' },
  { id: 'actions',   label: '실행항목',   prompt: '이 문서에서 실행 가능한 액션 아이템을 추출해줘' },
  { id: 'review',    label: '개선 제안',  prompt: '이 문서에서 빠진 부분이나 보완할 점을 알려줘' },
];

const PLANS_SAMPLE = [
  {
    id: 'P-001', title: '결제 모듈 기획서 v2', category: '기획', status: 'review',
    author: 'js', date: '5월 28일', aiRefined: true,
    content: '## 목적\n결제 모듈 v2 기획 문서입니다.\n\n## 핵심 요구사항\n- 토스페이먼츠 SDK 통합\n- 결제 오류 처리 플로우 정의\n- 환불/취소 시나리오 포함',
  },
  {
    id: 'P-002', title: '5/27 스프린트 리뷰 회의록', category: '회의록', status: 'shared',
    author: 'mk', date: '5월 27일', aiRefined: false,
    content: '## 참석자\n이지수, 김민지, 박성호\n\n## 논의 내용\n1. 스프린트 목표 달성률 57%\n2. 결제 PRD 블로킹 이슈 논의\n3. 다음 스프린트 우선순위 조정',
  },
  {
    id: 'P-003', title: 'Q2 제품 로드맵', category: '로드맵', status: 'done',
    author: 'js', date: '5월 25일', aiRefined: true,
    content: '## Q2 목표\n결제, 알림, 온보딩 기능 완성\n\n## 월별 계획\n- 5월: 결제 모듈 완성\n- 6월: 알림 시스템 + 온보딩 개선',
  },
  {
    id: 'P-004', title: 'API 문서화 가이드라인 v2.1', category: '기술문서', status: 'review',
    author: 'ys', date: '5월 24일', aiRefined: false,
    content: '## API 문서화 규칙\n모든 엔드포인트는 OpenAPI 3.0 스펙으로 작성\n\n## 필수 항목\n- 요청/응답 예시\n- 에러 코드 목록\n- 변경 이력',
  },
  {
    id: 'P-005', title: '온보딩 플로우 개선 기획', category: '기획', status: 'draft',
    author: 'yc', date: '5월 23일', aiRefined: false,
    content: '## 개선 배경\n신규 사용자 이탈률 32% → 개선 목표 15% 이하\n\n## 개선 방향\n1단계 권한 요청 최소화\n2단계 핵심 기능 1가지만 소개',
  },
  {
    id: 'P-006', title: '5/22 킥오프 회의록', category: '회의록', status: 'shared',
    author: 'ps', date: '5월 22일', aiRefined: true,
    content: '## 킥오프 미팅 요약\n스프린트 목표 공유 및 역할 배정 완료\n\n## 결정 사항\n- 결제 모듈 우선 개발\n- 디자인 핸드오프 5/26까지',
  },
];

// ── PlanCreateModal ───────────────────────────────────────────────

const PlanCreateModal = ({ plan = null, onClose }) => {
  const isEdit = plan !== null;
  const [title,    setTitle]    = useStateDash(plan?.title    || '');
  const [category, setCategory] = useStateDash(plan?.category || '기획');
  const [status,   setStatus]   = useStateDash(plan?.status   || 'draft');
  const [content,  setContent]  = useStateDash(plan?.content  || '');
  const [aiPrompt, setAiPrompt] = useStateDash('');
  const [aiResult, setAiResult] = useStateDash(null);
  const [aiLoading, setAiLoading] = useStateDash(false);

  const SECTION = { fontSize: 10, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 };

  const fakeAiRefine = (prompt) => {
    if (!content.trim()) return;
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      setAiLoading(false);
      const snippets = {
        '핵심 요약': `**핵심 요약**\n\n${content.split('\n').filter(l => l.trim()).slice(0, 3).map((l, i) => `${i + 1}. ${l.replace(/^#+\s*/, '').replace(/^-\s*/, '')}`).join('\n')}\n\n_실제 AI 연동 시 더 정확한 요약이 생성됩니다._`,
        '구조화': `## 개요\n${content.split('\n').find(l => l.trim()) || '문서 제목'}\n\n## 배경 및 목적\n[내용을 기반으로 자동 구성됩니다]\n\n## 핵심 내용\n${content.split('\n').filter(l => l.startsWith('-')).slice(0, 3).join('\n') || '- 항목 1\n- 항목 2'}\n\n## 다음 단계\n- [ ] 검토 요청\n- [ ] 팀 공유`,
        '실행항목': `**실행 가능한 액션 아이템**\n\n- [ ] ${content.split('\n').filter(l => l.trim()).slice(0, 2).map(l => l.replace(/^#+\s*/, '').replace(/^-\s*/, '')).join('\n- [ ] ')}\n- [ ] 관련 팀원에게 공유\n- [ ] 다음 회의에서 진행 상황 확인`,
        '개선 제안': `**문서 개선 제안**\n\n이 문서에서 보완하면 좋을 점:\n\n1. **배경/목적 섹션** 추가를 권장합니다\n2. **결정 근거**를 명시하면 추후 참조에 도움이 됩니다\n3. **관련 링크** (미션 ID, 참고 문서)를 추가하세요\n4. **마감일과 담당자**를 명확히 적어주세요`,
      };
      const key = Object.keys(snippets).find(k => prompt.includes(k)) || '핵심 요약';
      setAiResult(snippets[key]);
    }, 1100);
  };

  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
        zIndex: 200, backdropFilter: 'blur(3px)',
      }}/>
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 'min(960px, 94vw)', height: '88vh',
        background: 'var(--bg-elev-1)', border: '1px solid var(--border)',
        borderRadius: 16, boxShadow: '0 28px 80px rgba(0,0,0,0.45)',
        zIndex: 201, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* Header */}
        <div className="h-stack between" style={{ padding: '13px 18px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div className="h-stack gap-2">
            <Icon name="file" size={14} color="var(--fg-subtle)"/>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{isEdit ? '계획 문서 편집' : '새 계획 문서'}</span>
          </div>
          <div className="h-stack gap-2">
            <Button size="sm">{isEdit ? '저장' : '생성'}</Button>
            <button className="icon-btn" onClick={onClose}><Icon name="x" size={14}/></button>
          </div>
        </div>

        {/* Meta row */}
        <div className="h-stack gap-3" style={{ padding: '10px 18px', borderBottom: '1px solid var(--border)', flexShrink: 0, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="문서 제목..."
            style={{
              flex: 1, minWidth: 200, fontSize: 15, fontWeight: 600,
              background: 'transparent', border: 'none', outline: 'none',
              borderBottom: '1.5px solid var(--border)',
              padding: '4px 0', color: 'var(--fg)', fontFamily: 'inherit',
              transition: 'border-color 120ms',
            }}
            onFocus={e => { e.target.style.borderBottomColor = 'var(--primary)'; }}
            onBlur={e => { e.target.style.borderBottomColor = 'var(--border)'; }}
          />
          <select value={category} onChange={e => setCategory(e.target.value)} style={{
            height: 28, padding: '0 10px', borderRadius: 6, fontSize: 12,
            background: 'var(--bg-inset)', border: '1px solid var(--border)',
            color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer', outline: 'none',
          }}>
            {PLAN_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={status} onChange={e => setStatus(e.target.value)} style={{
            height: 28, padding: '0 10px', borderRadius: 6, fontSize: 12,
            background: 'var(--bg-inset)', border: '1px solid var(--border)',
            color: 'var(--fg)', fontFamily: 'inherit', cursor: 'pointer', outline: 'none',
          }}>
            {Object.entries(PLAN_STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        {/* Body: editor + AI panel */}
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 300px', minHeight: 0, overflow: 'hidden' }}>

          {/* Left: note editor */}
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ padding: '8px 18px 4px', ...SECTION }}>본문</div>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder={'회의에서 논의된 내용, 계획, 아이디어를 자유롭게 작성하세요...\n\n마크다운을 지원합니다.\n예) ## 논의 내용\n- 항목 1\n- 항목 2'}
              style={{
                flex: 1, padding: '10px 18px 18px',
                background: 'transparent', border: 'none', outline: 'none',
                borderRight: '1px solid var(--border)',
                resize: 'none', fontSize: 13.5, color: 'var(--fg)',
                fontFamily: 'inherit', lineHeight: 1.8, boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Right: AI panel */}
          <div style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto', background: 'var(--bg)' }}>

            {/* AI header */}
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div className="h-stack gap-2" style={{ marginBottom: 8 }}>
                <Icon name="sparkles" size={13} color="var(--primary)"/>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>AI 문서 정제</span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.55, marginBottom: 12 }}>
                왼쪽 본문 내용을 즉시 정제합니다.
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {AI_QUICK_ACTIONS.map(a => (
                  <button key={a.id} onClick={() => fakeAiRefine(a.prompt)} style={{
                    height: 26, padding: '0 10px', borderRadius: 999, fontSize: 11.5,
                    border: '1px solid var(--border)', background: 'var(--bg-inset)',
                    color: 'var(--fg-muted)', cursor: 'pointer', fontFamily: 'inherit',
                    transition: 'all 120ms var(--ease)',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--fg-muted)'; }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Direct prompt input */}
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ ...SECTION, marginBottom: 7 }}>직접 지시</div>
              <textarea
                value={aiPrompt}
                onChange={e => setAiPrompt(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (aiPrompt.trim()) { fakeAiRefine(aiPrompt); setAiPrompt(''); }
                  }
                }}
                placeholder={'예: PRD 형식으로 변환해줘\n예: 영어로 번역해줘\n(Enter로 실행)'}
                rows={3}
                style={{
                  width: '100%', background: 'var(--bg-inset)',
                  border: '1px solid var(--border)', borderRadius: 8,
                  padding: '8px 10px', fontSize: 12, color: 'var(--fg)',
                  fontFamily: 'inherit', resize: 'none', outline: 'none',
                  lineHeight: 1.6, boxSizing: 'border-box',
                  transition: 'border-color 120ms',
                }}
                onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
                onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
              />
              <div style={{ marginTop: 7, display: 'flex', justifyContent: 'flex-end' }}>
                <Button size="sm" icon="sparkles" onClick={() => {
                  if (aiPrompt.trim()) { fakeAiRefine(aiPrompt); setAiPrompt(''); }
                }}>정제하기</Button>
              </div>
            </div>

            {/* AI result area */}
            <div style={{ flex: 1, padding: '12px 14px' }}>
              {aiLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 0', gap: 10 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    border: '3px solid var(--primary-soft)', borderTopColor: 'var(--primary)',
                    animation: 'spin 0.8s linear infinite',
                  }}/>
                  <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>AI가 정제하는 중...</span>
                </div>
              ) : aiResult ? (
                <div>
                  <div style={{ ...SECTION, marginBottom: 8 }}>AI 제안</div>
                  <div style={{
                    padding: '10px 12px', background: 'var(--primary-soft)',
                    border: '1px solid var(--border)', borderRadius: 8,
                    fontSize: 12, color: 'var(--fg)', lineHeight: 1.7,
                    whiteSpace: 'pre-wrap', marginBottom: 10,
                    maxHeight: 220, overflowY: 'auto',
                  }}>
                    {aiResult}
                  </div>
                  <div className="h-stack gap-2">
                    <Button size="sm" onClick={() => { setContent(aiResult); setAiResult(null); }}>
                      본문에 적용
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setAiResult(null)}>취소</Button>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '24px 0', textAlign: 'center' }}>
                  <div style={{ fontSize: 24, marginBottom: 10 }}>✨</div>
                  <div style={{ fontSize: 12, color: 'var(--fg-subtle)', lineHeight: 1.65 }}>
                    버튼을 눌러 본문 내용을<br/>AI로 즉시 정제하세요
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};



Object.assign(window, { PLANS_SAMPLE, PLAN_CATEGORIES, PLAN_STATUS_MAP, PLAN_STATUS_TONE });
