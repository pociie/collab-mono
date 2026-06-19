/* global React, Icon, Button, Badge, AgentAvatar, AGENTS, TONE_COL */
const { useState: useStateSA } = React;

// ─── Data ─────────────────────────────────────────────────────────────────────

const AGENT_STATE = [
  {
    kind: 'design', label: 'Design', status: 'wait',
    task: 'Sub-agent 패널 UI 디자인 시안 3가지를 생성했습니다.',
    summary: '각 시안의 레이아웃 철학과 UX 목표가 다르므로, 진행 방향을 선택해 주세요.',
    progress: 75, ago: '잠시 전',
    coordination: {
      template: 'design',
      question: '세 가지 시안 중 진행할 방향을 선택해 주세요. 선택에 따라 다음 세부 디자인 단계가 결정됩니다.',
      options: [
        {
          label: '시안 A',
          short: 'Split-pane command center',
          desc: '좌우 분할 관리형',
          preview: 'split',
        },
        {
          label: '시안 B',
          short: 'Agent cards with inline decision',
          desc: '카드 그리드형',
          preview: 'grid',
        },
        {
          label: '시안 C',
          short: 'Conversational agent stream',
          desc: '채팅 스트림형',
          preview: 'chat',
        },
      ],
    },
  },
  {
    kind: 'code', label: 'Coding', status: 'wait',
    task: '토스 SDK 통합 방식 선택이 필요합니다.',
    summary: '코드 구조 분석 완료. 3가지 통합 전략과 예시 코드를 준비했습니다.',
    progress: 30, ago: '5분 전',
    coordination: {
      template: 'code',
      question: '각 방식의 구현 예시를 확인 후 통합 전략을 선택해 주세요.',
      options: [
        {
          label: 'A · Server-side',
          desc: '결제 요청을 서버에서 prepare. 보안 우수, 구현 복잡.',
          tags: ['보안 우수'],
          complexity: 4,
          code: `// server/payments.ts
export async function preparePayment(req) {
  const order = await db.orders.create({
    userId: req.userId,
    amount: req.amount,
    status: 'pending',
  });
  const result = await toss.prepare({
    amount: order.amount,
    orderId: order.id,
  });
  return result.clientKey;
}`,
        },
        {
          label: 'B · Client-side',
          desc: '브라우저 SDK 직접 호출. 빠른 구현, IDOR 주의.',
          tags: ['빠른 구현'],
          complexity: 2,
          code: `// client/payments.ts
const toss = await TossPayments(PUBLIC_KEY);
await toss.requestPayment({
  amount: order.amount, // ← 클라이언트가 금액 결정
  orderId: nanoid(),
});`,
        },
        {
          label: 'C · 하이브리드',
          desc: '결제는 클라이언트, 검증은 서버. 균형 잡힌 방식.',
          tags: ['권장'],
          complexity: 3,
          code: `// 1. 결제 요청: 클라이언트
await toss.requestPayment({ amount, orderId });

// 2. 서버에서 서명 검증
POST /api/payments/verify
{ orderId, signature } → 200 OK | 409 Mismatch`,
        },
      ],
    },
  },
  {
    kind: 'spec', label: 'Direction', status: 'wait',
    task: '프로젝트 방향 구체화를 위한 확인이 필요합니다.',
    summary: '요구사항 분석 중. 아래 질문에 답변해 주시면 작업을 재개합니다.',
    progress: 20, ago: '3분 전',
    coordination: {
      template: 'direction',
      question: '다음 질문들에 답변해 주세요. 답변을 바탕으로 작업 방향을 결정합니다.',
      questions: [
        { id: 'q1', label: '대상 플랫폼', placeholder: '예: iOS, Android, Web 중 우선순위를 알려주세요' },
        { id: 'q2', label: '출시 목표 일정', placeholder: '예: 2024년 3분기 베타, 4분기 정식 출시' },
        { id: 'q3', label: '주요 타겟 사용자', placeholder: '예: 20-30대 직장인, B2B SaaS 관리자 등' },
      ],
    },
  },
  {
    kind: 'qa', label: 'Research', status: 'busy',
    task: '결제 검증 시나리오 11/18 작성 중',
    summary: '결제 프로세스 엣지 케이스 시나리오 작성 중. 네트워크 타임아웃, 카드사 오류 처리 진행 중.',
    progress: 61, ago: '진행 중',
    coordination: null,
  },
];

const STATUS_LABEL = { busy: '작업 진행 중', wait: '조정 요청 중', done: '완료', error: '오류' };
const STATUS_TONE  = { busy: 'info', wait: 'warn', done: 'success', error: 'danger' };

// ─── Design preview SVGs ───────────────────────────────────────────────────────

const DesignPreviewSVG = ({ type, color }) => {
  if (type === 'split') return (
    <svg width="56" height="52" viewBox="0 0 56 52" fill="none">
      <rect x="2" y="2" width="20" height="48" rx="3" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <rect x="26" y="2" width="28" height="22" rx="3" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <rect x="26" y="28" width="28" height="22" rx="3" fill={`${color}10`} stroke={color} strokeWidth="1" strokeDasharray="3 2"/>
      <rect x="5" y="6" width="14" height="2.5" rx="1.25" fill={color} opacity="0.5"/>
      <rect x="5" y="11" width="10" height="2" rx="1" fill={color} opacity="0.3"/>
      <rect x="5" y="15" width="12" height="2" rx="1" fill={color} opacity="0.3"/>
      <rect x="5" y="19" width="9" height="2" rx="1" fill={color} opacity="0.3"/>
    </svg>
  );
  if (type === 'grid') return (
    <svg width="56" height="52" viewBox="0 0 56 52" fill="none">
      <rect x="2" y="2" width="24" height="22" rx="3" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <rect x="30" y="2" width="24" height="22" rx="3" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <rect x="2" y="28" width="24" height="22" rx="3" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <rect x="30" y="28" width="24" height="22" rx="3" fill={`${color}10`} stroke={color} strokeWidth="1" strokeDasharray="3 2"/>
      <rect x="5" y="5" width="10" height="2" rx="1" fill={color} opacity="0.5"/>
      <rect x="33" y="5" width="10" height="2" rx="1" fill={color} opacity="0.5"/>
      <rect x="5" y="31" width="10" height="2" rx="1" fill={color} opacity="0.5"/>
    </svg>
  );
  return (
    <svg width="56" height="52" viewBox="0 0 56 52" fill="none">
      <rect x="2" y="4" width="32" height="10" rx="5" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <rect x="20" y="20" width="34" height="10" rx="5" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <rect x="2" y="36" width="28" height="10" rx="5" fill={`${color}20`} stroke={color} strokeWidth="1.5"/>
      <circle cx="6" cy="9" r="2.5" fill={color} opacity="0.4"/>
      <circle cx="52" cy="25" r="2.5" fill={color} opacity="0.4"/>
    </svg>
  );
};

// ─── Design template ───────────────────────────────────────────────────────────

const DesignTemplate = ({ options, selected, onSelect }) => {
  const color = (AGENTS['design'] || {}).color || '#7C6FCD';
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
      {options.map((opt, i) => (
        <button
          key={i}
          onClick={() => onSelect(i)}
          style={{
            all: 'unset', cursor: 'pointer',
            border: `2px solid ${selected === i ? color : 'var(--border)'}`,
            borderRadius: 12,
            padding: '14px 10px 12px',
            background: selected === i ? `${color}12` : 'var(--bg-inset)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
            transition: 'border-color 120ms var(--ease), background 120ms var(--ease)',
          }}
        >
          <div style={{
            width: 88, height: 76,
            background: 'var(--bg-elev-1)',
            border: `1px solid ${selected === i ? color : 'var(--border)'}`,
            borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'border-color 120ms var(--ease)',
          }}>
            <DesignPreviewSVG type={opt.preview} color={selected === i ? color : 'var(--fg-subtle)'}/>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              fontSize: 13, fontWeight: 600, marginBottom: 3,
              color: selected === i ? color : 'var(--fg)',
            }}>
              {opt.label}
            </div>
            <div style={{ fontSize: 11, color: 'var(--fg-subtle)', lineHeight: 1.5 }}>{opt.short}</div>
            <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 1 }}>— {opt.desc}</div>
          </div>
        </button>
      ))}
    </div>
  );
};

// ─── Code template ─────────────────────────────────────────────────────────────

const ComplexityDots = ({ n, color }) => (
  <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
    {Array.from({ length: 4 }, (_, i) => (
      <span key={i} style={{
        width: 6, height: 6, borderRadius: '50%',
        background: i < n ? color : 'var(--border)',
        display: 'inline-block',
        transition: 'background 120ms',
      }}/>
    ))}
  </div>
);

const CodeTemplate = ({ options, selected, onSelect }) => {
  const [expanded, setExpanded] = useStateSA(null);
  const color = (AGENTS['code'] || {}).color || '#4CAF50';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {options.map((opt, i) => (
        <div
          key={i}
          style={{
            border: `2px solid ${selected === i ? color : 'var(--border)'}`,
            borderRadius: 10,
            background: selected === i ? `${color}0a` : 'var(--bg-inset)',
            overflow: 'hidden',
            transition: 'border-color 120ms var(--ease), background 120ms var(--ease)',
          }}
        >
          {/* Option header row */}
          <div
            style={{ padding: '10px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}
            onClick={() => onSelect(i)}
          >
            <div style={{
              width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
              border: `2px solid ${selected === i ? color : 'var(--border)'}`,
              background: selected === i ? color : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 120ms var(--ease)',
            }}>
              {selected === i && (
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--bg)' }}/>
              )}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: 13, fontWeight: 600,
                color: selected === i ? color : 'var(--fg)',
              }}>
                {opt.label}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--fg-muted)', marginTop: 2 }}>{opt.desc}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {opt.tags.map(t => (
                  <span key={t} style={{
                    fontSize: 10, padding: '2px 6px', borderRadius: 4,
                    background: `${color}22`, color, fontWeight: 600,
                  }}>{t}</span>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>복잡도</span>
                <ComplexityDots n={opt.complexity} color={color}/>
              </div>
            </div>
          </div>

          {/* Code toggle */}
          <div style={{ borderTop: '1px solid var(--border)' }}>
            <button
              onClick={() => setExpanded(expanded === i ? null : i)}
              style={{
                all: 'unset', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '6px 12px', width: '100%', boxSizing: 'border-box',
                fontSize: 11.5, color: 'var(--fg-subtle)',
              }}
            >
              <Icon name="code" size={11}/>
              <span>코드 예시</span>
              <span style={{ marginLeft: 'auto' }}>
                <Icon name={expanded === i ? 'chevron-up' : 'chevron-down'} size={10}/>
              </span>
            </button>
            {expanded === i && (
              <pre style={{
                margin: '0 10px 10px',
                padding: '10px 12px',
                background: 'var(--bg-elev-0, #111)',
                borderRadius: 7,
                fontSize: 11.5, lineHeight: 1.65,
                color: 'var(--fg-muted)',
                overflowX: 'auto',
                fontFamily: 'var(--mono, monospace)',
              }}>
                <code>{opt.code}</code>
              </pre>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Direction template ────────────────────────────────────────────────────────

const DirectionTemplate = ({ questions, answers, onChange }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    {questions.map(q => (
      <div key={q.id}>
        <label style={{
          display: 'block', fontSize: 12.5, fontWeight: 500,
          marginBottom: 5, color: 'var(--fg-muted)',
        }}>
          {q.label}
        </label>
        <textarea
          value={answers[q.id] || ''}
          onChange={e => onChange(q.id, e.target.value)}
          placeholder={q.placeholder}
          rows={2}
          style={{
            width: '100%', boxSizing: 'border-box',
            background: 'var(--bg-inset)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '8px 10px',
            fontSize: 12.5, color: 'var(--fg)',
            resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.55,
            outline: 'none',
            transition: 'border-color 120ms var(--ease)',
          }}
          onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
          onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
        />
      </div>
    ))}
  </div>
);

// ─── Coordination panel ────────────────────────────────────────────────────────

const CoordinationPanel = ({ agent, answers, onAnswerChange, onConfirm }) => {
  const [selected, setSelected] = useStateSA(null);
  const { coordination } = agent;
  if (!coordination) return null;

  const canConfirm = (() => {
    if (coordination.template === 'design' || coordination.template === 'code') return selected !== null;
    return coordination.questions.some(q => answers[q.id]?.trim());
  })();

  return (
    <div>
      {/* 조정 요청 box */}
      <div style={{
        background: 'rgba(184,138,0,0.08)',
        border: '1px solid rgba(184,138,0,0.28)',
        borderRadius: 10,
        padding: '10px 13px',
        marginBottom: 14,
        display: 'flex', gap: 8, alignItems: 'flex-start',
      }}>
        <Icon name="alert-circle" size={13} style={{ color: 'var(--warn)', marginTop: 1, flexShrink: 0 }}/>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--warn)', marginBottom: 4 }}>조정 요청</div>
          <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.6 }}>
            {coordination.question}
          </div>
        </div>
      </div>

      {coordination.template === 'design' && (
        <DesignTemplate options={coordination.options} selected={selected} onSelect={setSelected}/>
      )}
      {coordination.template === 'code' && (
        <CodeTemplate options={coordination.options} selected={selected} onSelect={setSelected}/>
      )}
      {coordination.template === 'direction' && (
        <DirectionTemplate questions={coordination.questions} answers={answers} onChange={onAnswerChange}/>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <Button
          variant="primary"
          icon="check"
          disabled={!canConfirm}
          onClick={() => canConfirm && onConfirm(agent.kind)}
          style={{ flex: 1 }}
        >
          선택 확정하고 계속 진행
        </Button>
        <Button variant="secondary" icon="info">상세 비교 요청</Button>
      </div>
    </div>
  );
};

// ─── Agent list item ───────────────────────────────────────────────────────────

const AgentListItem = ({ agent, selected, onClick }) => {
  const color = (AGENTS[agent.kind] || {}).color || 'var(--primary)';
  const dotColor = agent.status === 'busy' ? color
    : agent.status === 'wait' ? 'var(--warn)'
    : agent.status === 'done' ? 'var(--success)'
    : 'var(--danger)';

  return (
    <button
      onClick={onClick}
      style={{
        all: 'unset', cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 12px',
        borderRadius: 10,
        background: selected ? 'var(--bg-elev-2)' : 'transparent',
        border: `1px solid ${selected ? color : 'transparent'}`,
        width: '100%', boxSizing: 'border-box',
        transition: 'all 150ms var(--ease)',
      }}
    >
      <AgentAvatar kind={agent.kind} size={30} pulse={agent.status === 'busy'}/>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{agent.label} agent</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
            background: dotColor, display: 'inline-block',
          }}/>
          <span style={{
            fontSize: 11, color: 'var(--fg-subtle)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {STATUS_LABEL[agent.status]}
          </span>
        </div>
      </div>
      {agent.coordination && (
        <span style={{fontSize:11,fontWeight:500,color:'var(--warn)'}}>입력 필요</span>
      )}
    </button>
  );
};

// ─── Right panel ───────────────────────────────────────────────────────────────

const AgentDetailView = ({ agent, answers, onAnswerChange, onConfirm }) => {
  if (!agent) return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 10, color: 'var(--fg-subtle)', padding: 32,
    }}>
      <Icon name="users" size={28}/>
      <div style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.6 }}>
        에이전트를 선택하면<br/>작업 내용과 조정 요청을 확인할 수 있어요
      </div>
    </div>
  );

  const color = (AGENTS[agent.kind] || {}).color || 'var(--primary)';

  return (
    <div style={{ padding: '18px 20px', overflowY: 'auto', flex: 1 }} className="fade-in">

      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--border)',
      }}>
        <AgentAvatar kind={agent.kind} size={36} pulse={agent.status === 'busy'}/>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>{agent.label} agent</div>
          <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', marginTop: 1 }}>{agent.ago}</div>
        </div>
        <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[STATUS_TONE[agent.status]]}}><span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[STATUS_TONE[agent.status]],flexShrink:0}}/>{STATUS_LABEL[agent.status]}</span>
      </div>

      {/* 에이전트 작업 내용 */}
      <div style={{
        background: 'var(--bg-inset)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: '12px 14px',
        marginBottom: 16,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          marginBottom: 8, color: 'var(--fg-subtle)', fontSize: 11.5, fontWeight: 500,
        }}>
          <AgentAvatar kind={agent.kind} size={14}/>
          <span>에이전트 작업 내용</span>
        </div>
        <div style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 6 }}>
          {agent.task}
        </div>
        <div style={{ fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.6, marginBottom: 10 }}>
          {agent.summary}
        </div>
        <div style={{ height: 4, background: 'var(--bg-elev-1)', borderRadius: 999, overflow: 'hidden', marginBottom: 5 }}>
          <div style={{
            height: '100%', width: `${agent.progress}%`,
            background: agent.status === 'done' ? 'var(--success)' : color,
            transition: 'width 200ms var(--ease)',
          }}/>
        </div>
        <div style={{ fontSize: 11, color: 'var(--fg-subtle)', textAlign: 'right' }}>
          {agent.coordination
            ? '선택 후 → 세부 컴포넌트 설계 진행'
            : `${agent.progress}% 완료`}
        </div>
      </div>

      {/* Coordination or in-progress message */}
      {agent.coordination
        ? (
          <CoordinationPanel
            agent={agent}
            answers={answers}
            onAnswerChange={onAnswerChange}
            onConfirm={onConfirm}
          />
        )
        : (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: 8, padding: '24px 0',
            color: 'var(--fg-subtle)', fontSize: 12.5,
          }}>
            <Icon name="activity" size={20}/>
            <div>작업 진행 중 — 입력이 필요하지 않습니다.</div>
          </div>
        )
      }
    </div>
  );
};

// ─── Main ──────────────────────────────────────────────────────────────────────

const SubagentMonitor = ({ embedded = false }) => {
  const [selectedKind, setSelectedKind] = useStateSA(null);
  const [dirAnswers, setDirAnswers] = useStateSA({});
  const [confirmedAgents, setConfirmedAgents] = useStateSA(new Set());

  const agents = AGENT_STATE.filter(a => !confirmedAgents.has(a.kind));
  const selectedAgent = agents.find(a => a.kind === selectedKind) || null;
  const pendingCount = agents.filter(a => a.coordination !== null).length;

  const handleAnswerChange = (qid, val) =>
    setDirAnswers(prev => ({ ...prev, [qid]: val }));

  const handleConfirm = (kind) => {
    setConfirmedAgents(prev => new Set([...prev, kind]));
    setSelectedKind(null);
  };

  return (
    <div style={{
      display: 'flex', height: '100%', minHeight: embedded ? 0 : 460,
      background: 'var(--bg)',
      borderRadius: embedded ? 0 : 14,
      border: embedded ? 'none' : '1px solid var(--border)',
      overflow: 'hidden',
    }}>

      {/* ── Left: agent list ── */}
      <div style={{
        width: 248, flexShrink: 0,
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        background: 'var(--bg-elev-1)',
      }}>
        <div style={{
          padding: '15px 14px 10px',
          borderBottom: '1px solid var(--border)',
        }}>
          <div style={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
            color: 'var(--fg-subtle)', textTransform: 'uppercase',
          }}>
            Active Agents
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {agents.map(a => (
              <AgentListItem
                key={a.kind}
                agent={a}
                selected={selectedKind === a.kind}
                onClick={() => setSelectedKind(prev => prev === a.kind ? null : a.kind)}
              />
            ))}
          </div>
        </div>

        {/* Bottom: batch action */}
        {pendingCount > 0 && (
          <div style={{ padding: '12px 10px', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11.5, color: 'var(--fg-subtle)', marginBottom: 8, textAlign: 'center' }}>
              {pendingCount}개 에이전트 조정 필요
            </div>
            <Button variant="secondary" icon="send" style={{ width: '100%' }}>
              일괄 응답
            </Button>
          </div>
        )}
      </div>

      {/* ── Right: detail ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <h3 style={{ fontSize: 14.5, fontWeight: 600 }}>
            {selectedAgent
              ? `${selectedAgent.label} Agent — 조정 요청`
              : '에이전트 상세'}
          </h3>
          {selectedAgent && (
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="icon-btn"><Icon name="minimize" size={14}/></button>
              <button className="icon-btn"><Icon name="maximize" size={14}/></button>
            </div>
          )}
        </div>

        <AgentDetailView
          agent={selectedAgent}
          answers={dirAnswers}
          onAnswerChange={handleAnswerChange}
          onConfirm={handleConfirm}
        />
      </div>

    </div>
  );
};

Object.assign(window, { SubagentMonitor, AGENT_STATE });
