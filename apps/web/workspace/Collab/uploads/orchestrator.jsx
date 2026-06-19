/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS, TONE_COL */
const {
  useState: useStateOrch,
  useRef:   useRefOrch,
  useEffect: useEffectOrch,
} = React;

// ─── Task / Plan metadata ──────────────────────────────────────────────────────

const TASK_STATUS = {
  pending:       { icon: 'circle',    color: 'var(--fg-subtle)',  bg: 'var(--bg-elev-1)' },
  'in-progress': { icon: 'activity',  color: 'var(--primary)',    bg: 'var(--primary)' },
  completed:     { icon: 'check',     color: 'var(--success)',    bg: 'var(--success)' },
  failed:        { icon: 'x',         color: 'var(--danger)',     bg: 'var(--danger)' },
  blocked:       { icon: 'lock',      color: 'var(--warn)',       bg: 'var(--bg-elev-1)' },
  skipped:       { icon: 'minus',     color: 'var(--fg-subtle)',  bg: 'var(--bg-elev-1)' },
};

// ─── Initial chat data ─────────────────────────────────────────────────────────

const INITIAL_CHAT = [
  {
    id: 'm1', role: 'user', time: '오후 2:14',
    text: '결제 모듈 PRD를 작성해줘. Stripe와 토스페이먼츠 둘 다 고려해야 해. 국내 사용자 비중이 높으니 토스 메인으로 가는 게 맞을 것 같아.',
  },
  {
    id: 'm2', role: 'assistant', kind: 'system',
    text: '미션 분석 중 · 컨텍스트 수집 · 계획 수립 중',
  },
  {
    id: 'm3', role: 'assistant', kind: 'plan', p: {
      id: 'plan-1042',
      status: 'draft',
      title: '결제 모듈 PRD 작성',
      description: '토스페이먼츠 메인 / Stripe fallback 구조로 결제 모듈 전체 PRD를 작성합니다. 진입점 정의부터 에러 케이스, KPI 정의까지 포함.',
      stack: ['토스페이먼츠 SDK v1.9', 'Stripe Elements', 'TypeScript', 'Node.js'],
      riskNote: '섹션 3 에러 케이스 미완성 시 QA 단계 블로킹 가능. 토스 SDK 최신 버전 의존성 확인 필요.',
      ago: '오후 2:14',
      progress: { done: 0, total: 5 },
      tasks: [
        { id: 't1', label: '컨텍스트 수집 · Stripe + 토스 SDK 분석',         status: 'pending', complexity: 2, agent: 'spec' },
        { id: 't2', label: 'PRD 섹션 1–2 · 개요 · 결제 흐름 정의',           status: 'pending', complexity: 3, agent: 'spec' },
        { id: 't3', label: 'PRD 섹션 3 · 에러 케이스 · 예외 처리',           status: 'pending', complexity: 4, agent: 'spec',   deps: ['t2'] },
        { id: 't4', label: '결제 화면 와이어프레임 · 3안 검토',               status: 'pending', complexity: 2, agent: 'design', deps: ['t2'] },
        { id: 't5', label: '최종 검토 · 일관성 점검 · 승인 배포',            status: 'pending', complexity: 2, agent: 'spec',   deps: ['t3', 't4'] },
      ],
    },
  },
  {
    id: 'm4', role: 'user', time: '오후 2:16',
    text: '좋아, 실행해줘. t3 에러 케이스에서 네트워크 타임아웃 시나리오는 꼭 넣어줘.',
  },
  {
    id: 'm5', role: 'assistant', time: '오후 2:16',
    text: '계획 승인. t3에 네트워크 타임아웃 시나리오를 추가했습니다. Spec · Design · Code Agent 병렬 실행을 시작합니다.',
  },
  {
    id: 'm6', role: 'assistant', kind: 'plan', p: {
      id: 'plan-1042',
      status: 'in-progress',
      title: '결제 모듈 PRD 작성',
      description: '토스페이먼츠 메인 / Stripe fallback 구조로 결제 모듈 전체 PRD를 작성합니다.',
      ago: '오후 2:22',
      progress: { done: 3, total: 5 },
      tasks: [
        { id: 't1', label: '컨텍스트 수집 · Stripe + 토스 SDK 분석',                    status: 'completed',   complexity: 2, agent: 'spec' },
        { id: 't2', label: 'PRD 섹션 1–2 · 개요 · 결제 흐름 정의',                      status: 'completed',   complexity: 3, agent: 'spec' },
        { id: 't3', label: 'PRD 섹션 3 · 에러 케이스 · 네트워크 타임아웃 포함',          status: 'in-progress', complexity: 4, agent: 'spec' },
        { id: 't4', label: '결제 화면 와이어프레임 · 3안 생성 완료',                     status: 'completed',   complexity: 2, agent: 'design' },
        { id: 't5', label: '최종 검토 · 일관성 점검',                                    status: 'pending',     complexity: 2, agent: 'spec',  deps: ['t3'] },
      ],
    },
  },
];

// ─── TaskRow ───────────────────────────────────────────────────────────────────

const TaskRow = ({ t, last }) => {
  const s = TASK_STATUS[t.status] || TASK_STATUS.pending;
  const isActive = t.status === 'in-progress';
  const isDone   = t.status === 'completed';
  const agentColor = t.agent ? ((AGENTS[t.agent] || {}).color || 'var(--fg-subtle)') : null;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 9,
      padding: '6px 0',
      borderBottom: last ? 'none' : '1px solid var(--border)',
      opacity: t.status === 'pending' ? 0.65 : 1,
    }}>
      {/* Status dot */}
      <div style={{
        width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: isDone || isActive ? s.bg : 'var(--bg-elev-1)',
        border: `1.5px solid ${s.color}`,
      }}>
        <Icon
          name={s.icon}
          size={9}
          color={isDone || isActive ? '#fff' : s.color}
        />
      </div>

      {/* Label */}
      <span style={{
        flex: 1, fontSize: 12, lineHeight: 1.5,
        color: isDone ? 'var(--fg-subtle)' : 'var(--fg-muted)',
        textDecoration: t.status === 'skipped' ? 'line-through' : 'none',
      }}>
        {t.label}
      </span>

      {/* Complexity pips */}
      <div style={{ display: 'flex', gap: 2 }}>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} style={{
            width: 4, height: 4, borderRadius: '50%',
            background: i < t.complexity ? 'var(--fg-subtle)' : 'var(--border)',
            display: 'inline-block',
          }}/>
        ))}
      </div>

      {/* Agent dot */}
      {agentColor && (
        <span style={{
          width: 8, height: 8, borderRadius: '50%',
          background: agentColor, flexShrink: 0, opacity: 0.8,
        }}/>
      )}
    </div>
  );
};

// ─── PlanCard ──────────────────────────────────────────────────────────────────

const PLAN_BADGE = {
  draft:         { label: '초안 검토',    tone: 'neutral' },
  approved:      { label: '승인됨',       tone: 'info' },
  'in-progress': { label: '진행 중',      tone: 'info' },
  completed:     { label: '완료',         tone: 'success' },
};

const PlanCard = ({ p }) => {
  const [expanded, setExpanded] = useStateOrch(false);
  const isDraft = p.status === 'draft';
  const badge   = PLAN_BADGE[p.status] || PLAN_BADGE.draft;
  const pct     = p.progress.total > 0
    ? Math.round((p.progress.done / p.progress.total) * 100)
    : 0;

  const VISIBLE = 4;
  const visible = expanded ? p.tasks : p.tasks.slice(0, VISIBLE);
  const hidden  = p.tasks.length - VISIBLE;

  return (
    <div style={{
      background: 'var(--bg-elev-2)',
      border: `1px solid ${isDraft ? 'var(--primary)' : 'var(--border)'}`,
      borderRadius: 12,
      overflow: 'hidden',
    }}>

      {/* ── Card header ── */}
      <div style={{
        padding: '12px 14px 10px',
        background: isDraft ? 'var(--primary-soft)' : 'transparent',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, marginBottom: 6 }}>
          <Icon name="list" size={13} color="var(--fg-subtle)" style={{ marginTop: 3, flexShrink: 0 }}/>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 3 }}>{p.title}</div>
            <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.55 }}>{p.description}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5, flexShrink: 0 }}>
            <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[badge.tone]}}><span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[badge.tone],flexShrink:0}}/>{badge.label}</span>
            <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{p.ago}</span>
          </div>
        </div>

        {/* Tech stack */}
        {p.stack && (
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 6 }}>
            {p.stack.map(s => (
              <span key={s} style={{
                fontSize: 10, padding: '2px 6px', borderRadius: 4,
                background: 'var(--bg-inset)', border: '1px solid var(--border)',
                color: 'var(--fg-subtle)',
              }}>{s}</span>
            ))}
          </div>
        )}
      </div>

      {/* ── Progress ── */}
      <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
          <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>진행률</span>
          <span className="mono" style={{ fontSize: 11, color: 'var(--fg-muted)', fontWeight: 600 }}>
            {p.progress.done} / {p.progress.total}
          </span>
        </div>
        <div style={{ height: 4, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${pct}%`,
            background: p.status === 'completed' ? 'var(--success)' : 'var(--primary)',
            borderRadius: 999,
            transition: 'width 300ms var(--ease)',
          }}/>
        </div>
      </div>

      {/* ── Task list ── */}
      <div style={{ padding: '2px 14px 4px' }}>
        {visible.map((t, i) => (
          <TaskRow key={t.id} t={t} last={i === visible.length - 1 && (expanded || hidden <= 0)}/>
        ))}
        {!expanded && hidden > 0 && (
          <button
            onClick={() => setExpanded(true)}
            style={{
              all: 'unset', cursor: 'pointer', width: '100%',
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '6px 0', fontSize: 11.5, color: 'var(--fg-subtle)',
            }}
          >
            <Icon name="chevron-down" size={10}/>
            <span>{hidden}개 더 보기</span>
          </button>
        )}
      </div>

      {/* ── Risk note ── */}
      {p.riskNote && (
        <div style={{
          margin: '2px 14px 10px',
          padding: '7px 10px',
          background: 'rgba(227,165,58,0.07)',
          border: '1px solid rgba(227,165,58,0.22)',
          borderRadius: 7,
          display: 'flex', gap: 7, alignItems: 'flex-start',
        }}>
          <Icon name="alert-triangle" size={11} color="var(--warn)" style={{ marginTop: 1, flexShrink: 0 }}/>
          <span style={{ fontSize: 11.5, color: 'var(--fg-muted)', lineHeight: 1.55 }}>{p.riskNote}</span>
        </div>
      )}

      {/* ── Draft actions ── */}
      {isDraft && (
        <div style={{
          padding: '10px 14px',
          borderTop: '1px solid var(--border)',
          background: 'var(--bg-elev-1)',
          display: 'flex', gap: 8,
        }}>
        </div>
      )}
    </div>
  );
};

// ─── Chat messages ─────────────────────────────────────────────────────────────

const ChatMessage = ({ m }) => {
  if (m.kind === 'plan') return (
    <div className="msg fade-in">
      <AgentAvatar kind="orchestrator" size={26}/>
      <div style={{ flex: 1, minWidth: 0 }}>
        <PlanCard p={m.p}/>
      </div>
    </div>
  );

  if (m.kind === 'system') return (
    <div className="msg fade-in" style={{ justifyContent: 'center' }}>
      <div className="bubble system" style={{ fontSize: 11.5 }}>{m.text}</div>
    </div>
  );

  return (
    <div className={`msg ${m.role} fade-in`}>
      {m.role === 'assistant'
        ? <AgentAvatar kind="orchestrator" size={26}/>
        : <Avatar initials="YS" color="var(--primary)" size={26}/>
      }
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="bubble">{m.text}</div>
        {m.time && <div className="meta">{m.time}</div>}
      </div>
    </div>
  );
};

// ─── Active plan context tag ───────────────────────────────────────────────────

const ActivePlanTag = ({ messages }) => {
  const active = [...messages].reverse().find(m => m.kind === 'plan' && m.p.status === 'in-progress');
  if (!active) return null;
  const { p } = active;
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '4px 8px 4px 7px',
      background: 'var(--primary-soft)',
      border: '1px solid var(--primary)',
      borderRadius: 8,
      fontSize: 11.5, marginBottom: 8,
    }}>
      <Icon name="list" size={10} color="var(--primary)"/>
      <span style={{ color: 'var(--fg-subtle)' }}>계획:</span>
      <span style={{ fontWeight: 500, color: 'var(--fg)' }}>{p.title}</span>
      <span style={{
        padding: '1px 5px', borderRadius: 4,
        background: 'var(--primary)', color: '#fff',
        fontSize: 10, fontWeight: 700,
      }}>{p.progress.done}/{p.progress.total}</span>
    </div>
  );
};

// ─── Composer ──────────────────────────────────────────────────────────────────

const ChatComposer = ({ onSend, messages }) => {
  const [text, setText] = useStateOrch('');
  const [focused, setFocused] = useStateOrch(false);
  const taRef = useRefOrch(null);

  useEffectOrch(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 128) + 'px';
  }, [text]);

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setText('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
  };

  const canSend = text.trim().length > 0;

  return (
    <div style={{ padding: '10px 14px 14px', background: 'var(--bg)', flexShrink: 0 }}>
      <ActivePlanTag messages={messages}/>

      <div style={{
        background: 'var(--bg-elev-2)',
        border: `1px solid ${focused ? 'var(--primary)' : 'var(--border)'}`,
        borderRadius: 14,
        overflow: 'hidden',
        boxShadow: focused ? '0 0 0 3px var(--primary-soft)' : 'none',
        transition: 'border-color 150ms var(--ease), box-shadow 150ms var(--ease)',
      }}>

        {/* Textarea */}
        <textarea
          ref={taRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="계획을 수정하거나 새 미션을 지시하세요. 예: 'QA 시나리오도 계획에 추가해줘'"
          rows={1}
          style={{
            width: '100%', boxSizing: 'border-box',
            padding: '12px 14px 8px',
            background: 'transparent',
            border: 'none', outline: 'none', resize: 'none',
            fontSize: 13.5, color: 'var(--fg)', lineHeight: 1.6,
            fontFamily: 'inherit',
            minHeight: 44, maxHeight: 128,
          }}
        />

        {/* Toolbar */}
        <div style={{
          padding: '6px 10px 8px',
          display: 'flex', alignItems: 'center', gap: 2,
          borderTop: `1px solid ${canSend || focused ? 'var(--border)' : 'transparent'}`,
          transition: 'border-color 150ms',
        }}>
          {/* Left actions */}
          <button className="icon-btn" title="파일 첨부" style={{ opacity: 0.55, width: 28, height: 28 }}>
            <Icon name="attach" size={14}/>
          </button>
          <button className="icon-btn" title="에이전트 언급 (@)" style={{ opacity: 0.55, width: 28, height: 28 }}>
            <Icon name="users" size={13}/>
          </button>
          <button className="icon-btn" title="프롬프트 개선" style={{ opacity: 0.55, width: 28, height: 28 }}>
            <Icon name="sparkles" size={13}/>
          </button>

          <span style={{ flex: 1 }}/>

          {/* Hint */}
          <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginRight: 8, letterSpacing: '-0.01em' }}>
            ⇧↵ 줄바꿈
          </span>

          {/* Send button */}
          <button
            onClick={submit}
            disabled={!canSend}
            style={{
              width: 30, height: 30, borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: canSend ? 'var(--primary)' : 'var(--bg-elev-1)',
              border: `1px solid ${canSend ? 'var(--primary)' : 'var(--border)'}`,
              cursor: canSend ? 'pointer' : 'default',
              transition: 'background 150ms var(--ease), border-color 150ms var(--ease)',
              flexShrink: 0,
            }}
          >
            <Icon name="send" size={13} color={canSend ? '#fff' : 'var(--fg-subtle)'}/>
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main chat ─────────────────────────────────────────────────────────────────

const OrchestratorChat = ({ sideView = 'workflow-agent', onShowAgents, onShowWorkflow }) => {
  const [messages, setMessages]     = useStateOrch(INITIAL_CHAT);
  const [isAtBottom, setIsAtBottom] = useStateOrch(true);
  const [scrolled, setScrolled]     = useStateOrch(false);
  const [unread, setUnread]         = useStateOrch(0);

  const chatRef      = useRefOrch(null);
  const bottomRef    = useRefOrch(null);
  const atBottomRef  = useRefOrch(true); // ref mirror for closures

  const scrollToBottom = (behavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior });
  };

  const handleScroll = () => {
    const el = chatRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 52;
    const atTop    = el.scrollTop < 8;
    atBottomRef.current = atBottom;
    setIsAtBottom(atBottom);
    setScrolled(!atTop);
    if (atBottom) setUnread(0);
  };

  // Initial scroll to bottom (no animation)
  useEffectOrch(() => { scrollToBottom('auto'); }, []);

  // Auto-scroll logic on new messages
  useEffectOrch(() => {
    const last = messages[messages.length - 1];
    if (!last) return;
    if (last.role === 'user' || atBottomRef.current) {
      scrollToBottom('smooth');
    } else {
      setUnread(n => n + 1);
    }
  }, [messages]);

  const handleSend = (text) => {
    const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    setMessages(prev => [
      ...prev,
      { id: `u${Date.now()}`,     role: 'user',      text, time: now },
      { id: `s${Date.now() + 1}`, role: 'assistant', kind: 'system', text: '분석 중 · 계획 반영 준비 중' },
    ]);
  };

  return (
    <div className="agent-panel" style={{ borderLeft: 'none', height: '100%', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <div className="agent-panel-header">
        <div className="agent-panel-title">
          <AgentAvatar kind="orchestrator" size={22} pulse/>
          <span>Orchestrator</span>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 4, alignItems: 'center' }}>
            {onShowWorkflow && (
              <button
                onClick={onShowWorkflow}
                title="AI 미션 워크플로우"
                style={{
                  height: 26,
                  padding: '0 8px',
                  borderRadius: 6,
                  border: `1px solid ${sideView === 'workflow-agent' ? 'var(--primary)' : 'var(--border)'}`,
                  background: sideView === 'workflow-agent' ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
                  color: sideView === 'workflow-agent' ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: 'inherit',
                }}
              >
                <Icon name="branch" size={12}/>
                <span>Flow</span>
              </button>
            )}
            {onShowAgents && (
              <button
                onClick={onShowAgents}
                title="Active Agents"
                style={{
                  height: 26,
                  padding: '0 8px',
                  borderRadius: 6,
                  border: `1px solid ${sideView === 'active-agents' ? 'var(--primary)' : 'var(--border)'}`,
                  background: sideView === 'active-agents' ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
                  color: sideView === 'active-agents' ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 700,
                  fontFamily: 'inherit',
                }}
              >
                <Icon name="users" size={12}/>
                <span>Agents</span>
              </button>
            )}
            <button className="icon-btn"><Icon name="more" size={14}/></button>
          </span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 6 }}>
          <span style={{ color: 'var(--success)' }}>● </span>
          Spec · Design · Code Agent 활성 · 계획 진행 중
        </div>
      </div>

      {/* Chat area + scroll overlays — position:absolute fill pattern for reliable flex scroll */}
      <div style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden' }}>

        {/* Scrollable messages — fills parent exactly, no height:100% ambiguity */}
        <div
          ref={chatRef}
          className="agent-chat"
          style={{ position: 'absolute', inset: 0, overflowY: 'auto', overflowX: 'hidden' }}
          onScroll={handleScroll}
        >
          {messages.map(m => <ChatMessage key={m.id} m={m}/>)}
          <div ref={bottomRef}/>
        </div>

        {/* Top fade — visible when scrolled down from top */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 36,
          background: 'linear-gradient(to bottom, var(--bg-elev-1) 0%, transparent 100%)',
          pointerEvents: 'none', zIndex: 4,
          opacity: scrolled ? 1 : 0,
          transition: 'opacity 200ms var(--ease)',
        }}/>

        {/* Bottom fade — visible when not at bottom */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 48,
          background: 'linear-gradient(to top, var(--bg-elev-1) 0%, transparent 100%)',
          pointerEvents: 'none', zIndex: 4,
          opacity: isAtBottom ? 0 : 1,
          transition: 'opacity 200ms var(--ease)',
        }}/>

        {/* Scroll-to-bottom FAB */}
        <button
          onClick={() => { setUnread(0); scrollToBottom(); }}
          style={{
            position: 'absolute', bottom: 10, right: 14,
            width: 34, height: 34, borderRadius: '50%',
            background: 'var(--bg-elev-2)',
            border: '1px solid var(--border)',
            boxShadow: '0 2px 10px rgba(0,0,0,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 5,
            opacity: isAtBottom ? 0 : 1,
            transform: isAtBottom ? 'translateY(6px) scale(0.85)' : 'translateY(0) scale(1)',
            transition: 'opacity 200ms var(--ease), transform 200ms var(--ease)',
            pointerEvents: isAtBottom ? 'none' : 'auto',
          }}
        >
          <Icon name="chevron-down" size={14} color="var(--fg)"/>
          {unread > 0 && (
            <span style={{
              position: 'absolute', top: -5, right: -5,
              minWidth: 17, height: 17, borderRadius: 999,
              padding: '0 3px', boxSizing: 'border-box',
              background: 'var(--primary)', color: '#fff',
              fontSize: 9, fontWeight: 700, lineHeight: '17px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2px solid var(--bg)',
            }}>
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </div>

      {/* Modern composer */}
      <ChatComposer onSend={handleSend} messages={messages}/>
    </div>
  );
};

Object.assign(window, { OrchestratorChat, ChatMessage, PlanCard });
