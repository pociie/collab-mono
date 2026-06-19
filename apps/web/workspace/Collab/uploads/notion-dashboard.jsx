/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS, TEAM, TONE_COL */
const { useState: useStateND, useMemo: useMemoND } = React;

// =====================================================================
// Document-driven Dashboard (multi-doc) + 워크로드 + 마감 임박
// =====================================================================

// ---------- 노션 문서 데이터 ----------

const DOC_SPRINT = {
  id: 'd-sprint',
  emoji: '📋',
  title: 'Sprint Notes · 2026-W22',
  updated: '오늘 오후 1:24',
  blocks: [
    { id: 's-b1',  type: 'h1',    text: '5월 4주차 스프린트 노트' },
    { id: 's-b2',  type: 'meta',  author: 'js', initials: 'JL', color: '#8E97E8', name: '이지수', last: '오늘 1:24 편집', collaborators: ['mk','ps','ys','yc'] },
    { id: 's-b3',  type: 'callout', icon: '🎯', tone: 'primary', text: '이번 스프린트는 결제 모듈 v2와 온보딩 리워크가 핵심. PG는 토스 메인 / Stripe fallback으로 합의됨.' },
    { id: 's-b4',  type: 'h2',    text: '지난 회의 결정 사항' },
    { id: 's-b5',  type: 'bullet', text: 'PG 우선순위: 토스 메인 → SDK 통합은 하이브리드 방식.' },
    { id: 's-b6',  type: 'bullet', text: '로그인 톤은 친근함과 전문성의 균형형 — 시안 v3 진행.' },
    { id: 's-b7',  type: 'bullet', text: 'PRD 작성은 Spec Agent 주도, 검토는 PM + 백엔드.' },
    { id: 's-b8',  type: 'h2',    text: '이번 주 해야 할 작업' },
    { id: 's-b9',  type: 'p',     text: '아래 항목들은 아직 담당자가 정해지지 않았어요. Mission으로 추출해서 가져가세요.' },
    { id: 's-b10', type: 'todo', text: '결제 모듈 PRD 섹션 3 (에러 케이스) 보강',
                   candidate: true, candidateReason: 'AI 제안 · Spec Agent가 누락 발견', suggestedAgents: ['spec','doc'], eta: '0.5d', due: '2026-05-29' },
    { id: 's-b11', type: 'todo', text: '토스 SDK — 하이브리드 통합 스파이크',
                   candidate: true, suggestedAgents: ['code'], eta: '1d', due: '2026-05-30' },
    { id: 's-b12', type: 'todo', text: '결제 실패 시나리오 6종 QA 시나리오 작성',
                   candidate: true, suggestedAgents: ['qa','spec'], eta: '0.5d', due: '2026-06-01' },
    { id: 's-b13', type: 'todo', text: '로그인 와이어 v3 → 고해상도 시안 + 인터랙션 명세',
                   candidate: true, suggestedAgents: ['design'], eta: '1.5d', checked: true, assignedTo: 'mk' },
    { id: 's-b14', type: 'todo', text: 'API 변경점 가이드 v2.1 — 프론트 팀 공유',
                   candidate: true, suggestedAgents: ['doc'], eta: '0.5d', due: '2026-06-03' },
    { id: 's-b15', type: 'h2',    text: '논의가 필요한 항목' },
    { id: 's-b16', type: 'bullet', text: '결제 검증 webhook 멱등성 — 박성호 의견 수렴 필요.' },
    { id: 's-b17', type: 'bullet', text: '주간 리포트 자동화 일정은 다음 스프린트로 이월할지 결정.',
                   candidate: true, candidateReason: '결정 미루기로 분류됨', suggestedAgents: ['report'], eta: '0.5d', due: '2026-06-05' },
  ],
};

const DOC_PRD = {
  id: 'd-prd',
  emoji: '📄',
  title: '결제 모듈 PRD',
  updated: '어제 오후 6:12',
  blocks: [
    { id: 'p-b1', type: 'h1',    text: '결제 모듈 PRD v0.2' },
    { id: 'p-b2', type: 'meta',  initials: 'JL', color: '#8E97E8', name: '이지수', last: '어제 6:12 편집', collaborators: ['ps','ys'] },
    { id: 'p-b3', type: 'callout', icon: '⚠️', tone: 'default', text: 'v0.2는 토스 메인 + Stripe fallback 결정 반영본. 검토 의견 2건 미해결.' },
    { id: 'p-b4', type: 'h2',    text: '1. 개요' },
    { id: 'p-b5', type: 'p',     text: 'Pebble v2의 결제 모듈은 토스를 메인으로, Stripe를 글로벌 fallback으로 둔다.' },
    { id: 'p-b6', type: 'h2',    text: '2. 결제 흐름' },
    { id: 'p-b7', type: 'bullet', text: '장바구니 → 결제 페이지 (단일 단계)' },
    { id: 'p-b8', type: 'bullet', text: '토스 SDK가 결제 위젯 렌더링' },
    { id: 'p-b9', type: 'todo', text: '에러 케이스 6종 명세 추가 (PRD §3)',
                   candidate: true, candidateReason: 'PRD에서 누락된 섹션', suggestedAgents: ['spec','qa'], eta: '0.5d', due: '2026-05-29' },
    { id: 'p-b10', type: 'todo', text: '국제 카드 분기 알고리즘 정의',
                   candidate: true, suggestedAgents: ['spec','code'], eta: '0.5d', due: '2026-05-31' },
    { id: 'p-b11', type: 'h2',    text: '3. 검증' },
    { id: 'p-b12', type: 'code',  lang: 'ts', text: `POST /api/payments/verify
{ "orderId": "ord_8H2K9X", "amount": 29900 }` },
  ],
};

const DOC_BRIEF = {
  id: 'd-brief',
  emoji: '🎨',
  title: 'Design Brief · Onboarding',
  updated: '3일 전',
  blocks: [
    { id: 'b-b1', type: 'h1',    text: '온보딩 리워크 브리프' },
    { id: 'b-b2', type: 'meta',  initials: 'MK', color: '#D070BC', name: '김민지', last: '3일 전 편집', collaborators: ['ys','js'] },
    { id: 'b-b3', type: 'callout', icon: '💡', tone: 'primary', text: '목표: 첫 사용 24시간 안에 핵심 기능 1개 이상 활용. 현 활용률 28% → 50%+.' },
    { id: 'b-b4', type: 'h2',    text: '필요한 작업' },
    { id: 'b-b5', type: 'todo', text: '온보딩 3-step 와이어 → 인터랙션 명세',
                   candidate: true, suggestedAgents: ['design'], eta: '1d', due: '2026-06-04' },
    { id: 'b-b6', type: 'todo', text: '온보딩 카피 톤 리뷰 (현재 톤 분석 + 제안)',
                   candidate: true, suggestedAgents: ['doc'], eta: '0.5d', due: '2026-06-02' },
    { id: 'b-b7', type: 'todo', text: '튜토리얼 영상 vs 인터랙티브 가이드 A/B 비교',
                   candidate: true, candidateReason: '실험 후보로 분류됨', suggestedAgents: ['design','spec'], eta: '1.5d', due: '2026-06-08' },
    { id: 'b-b8', type: 'h2',    text: '참고 자료' },
    { id: 'b-b9', type: 'bullet', text: 'Linear 온보딩 — 3 step + 데모 데이터 패턴' },
    { id: 'b-b10', type: 'bullet', text: 'Notion AI 온보딩 — 1-task focus 패턴' },
  ],
};

const DOCS = [DOC_SPRINT, DOC_PRD, DOC_BRIEF];

const MISSION_CATEGORIES = ['Spec', 'Design', 'Code', 'QA', 'Doc', 'Report', '기타'];
const MISSION_CATEGORY_BY_AGENT = {
  spec: 'Spec',
  design: 'Design',
  code: 'Code',
  qa: 'QA',
  doc: 'Doc',
  report: 'Report',
};
const MISSION_CATEGORY_COLORS = {
  Spec: '#8E97E8',
  Design: '#D070BC',
  Code: '#2C7CD1',
  QA: '#3BB371',
  Doc: '#E3A53A',
  Report: '#C77700',
  '기타': '#8E9BB3',
};

// ---------- 노션 블록 ----------
const NotionBlock = ({ block, onExtract, onHover, isHovered, extractedIds }) => {
  const extracted = extractedIds.has(block.id);
  const handlers = block.candidate ? {
    onMouseEnter: () => onHover(block.id),
    onMouseLeave: () => onHover(null),
  } : {};

  const wrap = (children, opts = {}) => (
    <div {...handlers} style={{position: 'relative', padding: opts.tight ? '2px 0' : '4px 0', ...(opts.style || {})}}>
      {block.candidate && (
        <span style={{
          position: 'absolute', left: -22, top: 12, display: 'flex', alignItems: 'center', height: 14,
          opacity: isHovered || extracted ? 1 : 0.35,
          transition: 'opacity 120ms var(--ease)',
        }} title={extracted ? '추출됨' : (block.candidateReason || 'AI 미션 후보')}>
          <Icon name="sparkles" size={12} color={extracted ? 'var(--success)' : 'var(--primary)'}/>
        </span>
      )}
      {children}
      {block.candidate && isHovered && !extracted && (
        <button onClick={(e) => { e.stopPropagation(); onExtract(block); }}
                style={{
                  position: 'absolute', right: -8, top: 4,
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  height: 26, padding: '0 10px',
                  background: 'var(--bg-elev-2)', border: '1px solid var(--primary)',
                  color: 'var(--primary-soft-fg)', borderRadius: 8,
                  fontSize: 11.5, fontWeight: 500, cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)', whiteSpace: 'nowrap', fontFamily: 'inherit',
                }}>
          <Icon name="plus" size={11}/>미션으로 추출
        </button>
      )}
      {extracted && (
        <span style={{
          position: 'absolute', right: 8, top: 6,
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 10.5, fontWeight: 500, color: 'var(--success)',
          background: 'var(--success-soft)', padding: '2px 8px', borderRadius: 999,
        }}>
          <Icon name="check" size={10}/>Mission
        </span>
      )}
    </div>
  );

  switch (block.type) {
    case 'h1':
      return wrap(<h1 style={{fontSize: 24, fontWeight: 700, marginBottom: 4, letterSpacing: '-0.02em'}}>{block.text}</h1>, { tight: true });
    case 'meta':
      return (
        <div className="h-stack gap-3" style={{paddingBottom: 12, marginBottom: 14, borderBottom: '1px solid var(--border)'}}>
          <Avatar initials={block.initials} color={block.color} size={20}/>
          <span style={{fontSize: 12, fontWeight: 500}}>{block.name}</span>
          <span style={{fontSize: 11.5, color: 'var(--fg-subtle)'}}>· {block.last}</span>
          <div className="avatar-stack h-stack" style={{marginLeft: 'auto'}}>
            {(block.collaborators || []).map((id, i) => {
              const p = TEAM.find(t => t.id === id);
              return p ? <Avatar key={i} initials={p.initials} color={p.color} size={16}/> : null;
            })}
          </div>
        </div>
      );
    case 'h2':
      return wrap(<h2 style={{fontSize: 15, fontWeight: 600, marginTop: 18, marginBottom: 6, letterSpacing: '-0.015em'}}>{block.text}</h2>, { tight: true });
    case 'p':
      return wrap(<p style={{fontSize: 13, color: 'var(--fg)', lineHeight: 1.7}}>{block.text}</p>);
    case 'bullet':
      return wrap(
        <div style={{display: 'flex', gap: 10, fontSize: 13, lineHeight: 1.7, paddingLeft: 4}}>
          <span style={{color: 'var(--fg-muted)', marginTop: 1}}>•</span>
          <span style={{flex: 1}}>{block.text}</span>
        </div>
      );
    case 'callout':
      return wrap(
        <div style={{
          display: 'flex', gap: 12, padding: '12px 14px',
          background: block.tone === 'primary' ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
          border: '1px solid var(--border)', borderRadius: 10, margin: '6px 0',
        }}>
          <span style={{fontSize: 16, lineHeight: 1.3}}>{block.icon}</span>
          <div style={{fontSize: 12.5, lineHeight: 1.7, color: 'var(--fg)'}}>{block.text}</div>
        </div>,
        { tight: true }
      );
    case 'todo':
      return wrap(
        <div style={{
          display: 'flex', gap: 10, alignItems: 'flex-start',
          fontSize: 13, lineHeight: 1.6, padding: '5px 6px', borderRadius: 6,
          background: isHovered ? 'var(--bg-subtle)' : 'transparent',
          transition: 'background 120ms var(--ease)',
        }}>
          <span style={{
            flexShrink: 0, marginTop: 3,
            width: 15, height: 15, borderRadius: 4,
            border: `1.5px solid ${block.checked ? 'var(--success)' : 'var(--border-strong)'}`,
            background: block.checked ? 'var(--success)' : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{block.checked && <Icon name="check" size={10} color="#fff"/>}</span>
          <div style={{flex: 1, minWidth: 0}}>
            <div style={{
              color: block.checked ? 'var(--fg-subtle)' : 'var(--fg)',
              textDecoration: block.checked ? 'line-through' : 'none',
            }}>{block.text}</div>
            {block.assignedTo && (() => {
              const p = TEAM.find(t => t.id === block.assignedTo);
              return p ? (
                <div className="h-stack gap-1" style={{marginTop: 4}}>
                  <span className="chip" style={{height: 18, padding: '0 6px', fontSize: 10.5, gap: 4}}>
                    <Avatar initials={p.initials} color={p.color} size={11}/>{p.name}이 진행 중
                  </span>
                </div>
              ) : null;
            })()}
          </div>
        </div>
      );
    case 'code':
      return wrap(
        <pre className="mono" style={{
          margin: '8px 0', padding: 12,
          background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 8,
          fontSize: 11.5, lineHeight: 1.65, overflow: 'auto',
        }}>{block.text}</pre>,
        { tight: true }
      );
    default:
      return null;
  }
};

// ---------- Mission 카드 ----------
const MissionDragCard = ({ m, onDragStart, onDragEnd, dragging, onCardClick }) => {
  const owner = m.assignee ? TEAM.find(t => t.id === m.assignee) : null;
  return (
    <div draggable
         onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/mission-id', m.id); onDragStart(m.id); }}
         onDragEnd={onDragEnd}
         onClick={(e) => { if (!dragging) { e.stopPropagation(); onCardClick?.(m); } }}
         style={{
           background: 'var(--bg-elev-2)', border: '1px solid var(--border)',
           borderRadius: 10, padding: 12, cursor: dragging ? 'grabbing' : 'pointer', userSelect: 'none',
           opacity: dragging ? 0.4 : 1, transition: 'all 120ms var(--ease)',
         }}
         onMouseEnter={(e) => { if (!dragging) { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}}
         onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none'; }}>
      <div className="h-stack gap-2" style={{marginBottom: 6}}>
        {m.source === 'doc' && (
          <span className="chip" style={{height: 18, padding: '0 6px', fontSize: 10, gap: 4, background: 'var(--primary-soft)', color: 'var(--primary-soft-fg)', borderColor: 'transparent'}}>
            <Icon name="file" size={9}/>{m.fromDoc}
          </span>
        )}
        {m.source === 'manual' && <span className="chip" style={{height: 18, padding: '0 6px', fontSize: 10}}>직접 작성</span>}
        <span style={{marginLeft: 'auto', fontSize: 10, color: 'var(--fg-subtle)'}} className="mono">{m.eta}</span>
      </div>
      <div style={{fontSize: 12.5, fontWeight: 500, lineHeight: 1.45, marginBottom: 10}}>{m.title}</div>
      <div className="h-stack between">
        <div className="h-stack gap-1">
          {(m.suggestedAgents || []).map(a => (
            <span key={a} title={AGENTS[a].name + ' Agent'}>
              <AgentAvatar kind={a} size={15}/>
            </span>
          ))}
        </div>
        {owner ? (
          <div className="h-stack gap-1">
            <Avatar initials={owner.initials} color={owner.color} size={15}/>
            <span style={{fontSize: 11, color: 'var(--fg-muted)'}}>{owner.name}</span>
          </div>
        ) : (
          <span style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>미할당</span>
        )}
      </div>
    </div>
  );
};

// ---------- Lane ----------
const MissionLane = ({ id, title, subtitle, count, avatar, missions, onDrop, dragOver, onDragOver, onDragLeave, isMine, draggedId }) => (
  <div
    onDragOver={(e) => { e.preventDefault(); onDragOver(id); }}
    onDragLeave={() => onDragLeave(id)}
    onDrop={(e) => { e.preventDefault(); onDrop(id, e.dataTransfer.getData('text/mission-id')); }}
    style={{
      background: 'var(--bg-elev-1)',
      border: `1px ${dragOver ? 'solid' : isMine ? 'solid' : 'dashed'} ${dragOver ? 'var(--primary)' : isMine ? 'var(--primary)' : 'var(--border)'}`,
      ...(dragOver ? { background: 'var(--primary-soft)' } : null),
      borderRadius: 12, padding: 14, transition: 'all 150ms var(--ease)', minHeight: 80,
    }}>
    <div className="h-stack between" style={{marginBottom: 10}}>
      <div className="h-stack gap-2">
        {avatar}
        <div>
          <div style={{fontSize: 13, fontWeight: 600}}>{title}</div>
          {subtitle && <div style={{fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1}}>{subtitle}</div>}
        </div>
      </div>
      <div className="h-stack gap-2">
        <span className="chip num" style={{height: 20, padding: '0 8px', fontSize: 11}}>{count}</span>
        {isMine && draggedId && <span style={{fontSize: 10.5, color: 'var(--primary-soft-fg)', fontWeight: 500}}>여기에 놓기</span>}
      </div>
    </div>
    <div className="v-stack gap-2" style={{minHeight: 40}}>
      {missions.length === 0 && (
        <div style={{fontSize: 12, color: 'var(--fg-subtle)', padding: '14px 4px', textAlign: 'center'}}>
          {isMine ? '여기로 미션을 끌어다 놓으세요' : '아직 비어있어요'}
        </div>
      )}
      {missions}
    </div>
  </div>
);

// ---------- 워크로드 / 마감 ----------
const computeDaysLeft = (dateStr) => {
  if (!dateStr) return null;
  const due = new Date(dateStr);
  const now = new Date('2026-05-28');
  const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  return diff;
};

const WorkloadPanel = ({ missions }) => {
  const CAPACITY = 5;
  const byMember = TEAM.map(p => {
    const ms = missions.filter(m => m.assignee === p.id);
    const load = ms.reduce((s, m) => s + (parseFloat(m.eta) || 0), 0);
    return { p, ms, load };
  });

  return (
    <div className="card compact" style={{padding: 16}}>
      <div className="h-stack between" style={{marginBottom: 12}}>
        <h3 style={{fontSize: 14, fontWeight: 600}}>팀 워크로드</h3>
        <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>주당 {CAPACITY}d 기준</span>
      </div>
      <div className="v-stack gap-3">
        {byMember.map(({ p, ms, load }) => {
          const ratio = load / CAPACITY;
          const over = ratio > 1;
          const tone = ratio >= 0.95 ? 'var(--danger)' : ratio >= 0.7 ? 'var(--warn)' : ratio >= 0.3 ? 'var(--success)' : 'var(--fg-subtle)';
          return (
            <div key={p.id} className="h-stack gap-3">
              <Avatar initials={p.initials} color={p.color} size={24}/>
              <div style={{flex: 1, minWidth: 0}}>
                <div className="h-stack between" style={{marginBottom: 4}}>
                  <div className="h-stack gap-2">
                    <span style={{fontSize: 12.5, fontWeight: 500}}>{p.name}</span>
                    <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{p.role}</span>
                  </div>
                  <div className="h-stack gap-1">
                    <span className="mono" style={{fontSize: 11.5, color: tone, fontWeight: 600}}>{load.toFixed(1)}d</span>
                    <span className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)'}}>/ {CAPACITY}d</span>
                  </div>
                </div>
                <div style={{height: 5, background: 'var(--bg-inset)', borderRadius: 999, overflow: 'hidden', position: 'relative'}}>
                  <div style={{
                    height: '100%', width: `${Math.min(100, ratio * 100)}%`,
                    background: tone, transition: 'width 200ms var(--ease)',
                  }}/>
                  {over && (
                    <div style={{
                      position: 'absolute', top: 0, right: 0, height: '100%', width: `${(ratio - 1) * 100}%`,
                      background: 'repeating-linear-gradient(45deg, var(--danger), var(--danger) 3px, transparent 3px, transparent 6px)',
                    }}/>
                  )}
                </div>
              </div>
              <span style={{fontSize: 11.5, color: 'var(--fg-muted)', minWidth: 24, textAlign: 'right'}}>{ms.length}건</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DeadlinePanel = ({ missions }) => {
  const withDue = missions
    .filter(m => m.due)
    .map(m => ({ ...m, daysLeft: computeDaysLeft(m.due) }))
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const dueLabel = (d) => {
    if (d == null) return '';
    if (d < 0)  return `D+${Math.abs(d)} 지연`;
    if (d === 0) return 'D-day';
    return `D-${d}`;
  };
  const dueTone = (d) => {
    if (d == null) return 'var(--fg-subtle)';
    if (d < 0) return 'var(--danger)';
    if (d <= 1) return 'var(--warn)';
    if (d <= 3) return 'var(--primary-soft-fg)';
    return 'var(--fg-muted)';
  };

  return (
    <div className="card compact" style={{padding: 16}}>
      <div className="h-stack between" style={{marginBottom: 12}}>
        <h3 style={{fontSize: 14, fontWeight: 600}}>마감 임박</h3>
        <span className="chip" style={{height: 20, padding: '0 8px', fontSize: 11}}>{withDue.length}</span>
      </div>
      {withDue.length === 0 ? (
        <div style={{fontSize: 12, color: 'var(--fg-subtle)', padding: '14px 4px', textAlign: 'center'}}>
          마감 임박 미션이 없어요
        </div>
      ) : (
        <div className="v-stack gap-2" style={{maxHeight: 280, overflow: 'auto'}}>
          {withDue.slice(0, 8).map(m => {
            const owner = m.assignee ? TEAM.find(t => t.id === m.assignee) : null;
            return (
              <div key={m.id} style={{
                display: 'grid', gridTemplateColumns: '52px 1fr auto', gap: 10, alignItems: 'center',
                padding: '8px 10px', borderRadius: 8,
                background: m.daysLeft <= 1 && m.daysLeft >= 0 ? 'rgba(227,165,58,0.08)' : m.daysLeft < 0 ? 'rgba(226,102,102,0.08)' : 'var(--bg-subtle)',
              }}>
                <div style={{textAlign: 'center'}}>
                  <div className="mono" style={{fontSize: 11, fontWeight: 600, color: dueTone(m.daysLeft)}}>{dueLabel(m.daysLeft)}</div>
                  <div style={{fontSize: 10, color: 'var(--fg-subtle)', marginTop: 1}}>{m.due.slice(5)}</div>
                </div>
                <div style={{minWidth: 0}}>
                  <div className="u-truncate" style={{fontSize: 12.5, fontWeight: 500}}>{m.title}</div>
                  <div className="h-stack gap-1" style={{marginTop: 3}}>
                    {(m.suggestedAgents || []).map(a => <AgentAvatar key={a} kind={a} size={11}/>)}
                    <span style={{fontSize: 10.5, color: 'var(--fg-subtle)', marginLeft: 4}}>{m.fromDoc || '직접 작성'}</span>
                  </div>
                </div>
                {owner ? <Avatar initials={owner.initials} color={owner.color} size={20}/>
                       : <span className="chip" style={{height: 20, padding: '0 8px', fontSize: 10}}>미할당</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const normalizeNotionMission = (m, docs = []) => {
  const dueFmt = m.due
    ? (() => { const d = new Date(m.due); return `${d.getMonth() + 1}월 ${d.getDate()}일`; })()
    : '미정';

  const srcDoc   = docs.find(d => d.id === m.fromDocId) || null;
  const srcBlock = srcDoc ? srcDoc.blocks.find(b => b.id === m.blockId) : null;

  let srcContext = [];
  if (srcDoc && srcBlock) {
    const idx = srcDoc.blocks.indexOf(srcBlock);
    for (let i = idx - 1; i >= 0; i--) {
      const t = srcDoc.blocks[i].type;
      if (t === 'h2' || t === 'h1') { srcContext = [srcDoc.blocks[i], srcBlock]; break; }
    }
    if (srcContext.length === 0) srcContext = [srcBlock];
  }
  const initCategory = MISSION_CATEGORY_BY_AGENT[(m.suggestedAgents || [])[0]] || '기타';
  const sourceText = srcContext.map(b => b.text).filter(Boolean).join('\n');

  return {
    id:           m.id,
    title:        m.title,
    description:  srcBlock
      ? (srcBlock.candidateReason || `${(srcDoc.title || '').split(' · ')[0]}에서 추출된 미션`)
      : '',
    status:       m.lane === 'mine' ? 'progress' : 'wait',
    owner:        m.assignee || 'ys',
    due:          m.due || '',
    dueLabel:     dueFmt,
    agents:       m.suggestedAgents || ['spec'],
    checklist:    [],
    priority:     'normal',
    srcDocEmoji:  srcDoc ? srcDoc.emoji : '📄',
    srcDocTitle:  srcDoc ? srcDoc.title : (m.fromDoc || ''),
    srcContext,
    eta:          m.eta,
    templateGoals: [
      {
        goal: m.title,
        category: initCategory,
        description: [
          srcBlock?.candidateReason ? `추출 사유: ${srcBlock.candidateReason}` : '',
          sourceText ? `Active Docs 근거:\n${sourceText}` : '',
          '이 목표를 완료 가능한 작업 단위로 구체화하고, 필요한 산출물을 아래에 상세히 작성합니다.',
        ].filter(Boolean).join('\n\n'),
      },
      {
        goal: '보고서 템플릿 목표와 완료 기준 작성',
        category: 'Report',
        description: '배포된 미션이 workspace의 미션 다시보기에서 바로 이해되도록 목적, 산출물, 검토 기준, 다음 액션을 정리합니다.',
      },
    ],
    suggestedObjectives: [
      { goal: '원문 요구사항을 작업 가능한 체크포인트로 분해', category: initCategory, description: 'Active Docs에서 추출된 항목을 세부 목표와 완료 조건으로 나눕니다.' },
      { goal: '연결 문서와 의존 작업 명시', category: 'Doc', description: '원문 문서, 관련 팀, 검토자가 확인해야 할 의존성을 미션 보고서에 남깁니다.' },
    ],
  };
};

// ---------- 미션 상태 ----------
const MISSION_STATUSES = [
  { id: 'discuss',  label: '논의',      desc: '최초 상태 · 방향 논의 중',       color: '#E3A53A', bg: 'rgba(227,165,58,0.12)'  },
  { id: 'progress', label: '진행 중',   desc: '미션 배포 완료 · 작업 중',       color: '#2C7CD1', bg: 'rgba(44,124,209,0.12)'  },
  { id: 'deployed', label: '배포 완료', desc: '배포 완료 · 검증 단계',          color: '#3BB371', bg: 'rgba(59,179,113,0.12)'  },
  { id: 'paused',   label: '중단',      desc: '작업 중단 · 재개 대기',          color: '#E26666', bg: 'rgba(226,102,102,0.12)' },
  { id: 'closed',   label: '종료',      desc: '완전 종료',                      color: '#8E9BB3', bg: 'rgba(142,155,179,0.12)' },
];

const normalizeMissionStep = (step, idx, fallbackCategory) => ({
  id: step.id || `step-${idx}`,
  goal: step.goal || step.title || '',
  category: step.category || fallbackCategory || '기타',
  description: step.description || step.detail || '',
  attachments: step.attachments || [],
});

const buildMissionTemplateSteps = (mission, initCategory) => {
  const fromMission = mission?.templateGoals || mission?.reportTemplate || [];
  if (fromMission.length > 0) {
    return fromMission.map((step, idx) => normalizeMissionStep(step, idx, initCategory));
  }

  const contextText = (mission?.srcContext || []).map(block => block.text).filter(Boolean).join('\n');
  return [
    normalizeMissionStep({
      goal: mission?.title || '',
      category: initCategory,
      description: [
        mission?.description,
        contextText ? `근거 문서:\n${contextText}` : '',
      ].filter(Boolean).join('\n\n'),
    }, 0, initCategory),
    normalizeMissionStep({
      goal: '완료 기준과 보고서 항목 확정',
      category: 'Report',
      description: '워크스페이스의 미션 다시보기에서 바로 확인할 수 있도록 결과물, 검토 기준, 다음 작업 조건을 정리합니다.',
    }, 1, initCategory),
  ];
};

const buildSuggestedGoals = (mission, initCategory) => {
  const existing = mission?.suggestedObjectives || [];
  const base = [
    { goal: '핵심 목표와 완료 기준 명확화', category: initCategory, description: '무엇을 완료로 볼지, 어떤 산출물이 workspace 문서에 남아야 하는지 정리합니다.' },
    { goal: '검토자에게 전달할 리스크와 의존성 작성', category: 'Report', description: '블로킹 요소, 의사결정 필요 항목, 연결된 팀/문서 의존성을 보고서에 남깁니다.' },
  ];
  return [...existing, ...base].map((goal, idx) => normalizeMissionStep(goal, `suggest-${idx}`, initCategory));
};

const personToReplayMember = (id, fallbackRole = 'Contributor') => {
  const p = TEAM.find(t => t.id === id);
  return p ? { initials: p.initials, name: p.name, color: p.color, role: p.role || fallbackRole } : null;
};

const buildMissionReplay = ({ mission, title, steps, assignee, collaborators, reviewers, approvals, status, dueDate, teamName }) => {
  const statusInfo = MISSION_STATUSES.find(s => s.id === status) || MISSION_STATUSES[0];
  const replaySteps = steps.map((s, i) => {
    const mainAgent = (mission?.agents || [])[i] || (mission?.agents || [])[0] || 'spec';
    return {
      id: s.id || `step-${i}`,
      label: s.goal || `Step ${i + 1}`,
      agent: AGENTS[mainAgent] ? mainAgent : 'spec',
      done: false,
      progress: i === 0 ? 20 : 0,
      detail: s.description || '상세 설명이 아직 작성되지 않았습니다.',
      category: s.category,
    };
  });

  const members = [
    personToReplayMember(assignee, 'Owner'),
    ...collaborators.map(id => personToReplayMember(id, 'Collaborator')),
    ...reviewers.map(id => personToReplayMember(id, approvals[id] ? 'Reviewer · 승인' : 'Reviewer')),
  ].filter(Boolean);

  return {
    id: mission?.id || 'mission-draft',
    title: title || mission?.title || '새 미션',
    subtitle: teamName || mission?.teamName || mission?.srcDocTitle || 'Mission report',
    summary: mission?.description || '배포된 미션 보고서입니다.',
    status: statusInfo.label,
    dueDate,
    sourceTitle: mission?.srcDocTitle || '',
    sourceEmoji: mission?.srcDocEmoji || '📄',
    generatedAt: '2026-05-29',
    members: members.length ? members : [{ initials: 'YS', name: '유승현', color: 'var(--primary)', role: 'Owner' }],
    steps: replaySteps,
    stepDetail: steps.reduce((acc, s, i) => {
      const id = s.id || `step-${i}`;
      acc[id] = {
        outputs: [
          {
            name: `${s.goal || `Step ${i + 1}`} 보고서`,
            type: 'doc',
            preview: [
              `## 목표\n${s.goal || '목표 미작성'}`,
              s.description ? `## 상세\n${s.description}` : '',
              s.attachments?.length ? `## 첨부\n${s.attachments.map(a => `- ${a.name || a.url || a.type}`).join('\n')}` : '',
            ].filter(Boolean).join('\n\n'),
          },
        ],
        adjustments: [],
      };
      return acc;
    }, {}),
  };
};

const publishMissionReplay = (replay) => {
  if (typeof window === 'undefined') return;
  window.__COLLAB_MISSION_REPLAY__ = replay;
  window.dispatchEvent?.(new CustomEvent('collab:mission-replay', { detail: replay }));
};

// ---------- 미션 보고서 모달 ----------
const MissionReportModal = ({ title, steps, assignee, collaborators, reviewers, approvals, status, dueDate, teamName, mission, replay, onClose, onOpenWorkspace }) => {
  const statusInfo = MISSION_STATUSES.find(s => s.id === status) || MISSION_STATUSES[0];
  const assigneePerson = TEAM.find(t => t.id === assignee);
  const today = '2026-05-29';
  const replayDoc = replay || buildMissionReplay({ mission, title, steps, assignee, collaborators, reviewers, approvals, status, dueDate, teamName });

  const openWorkspace = () => {
    publishMissionReplay(replayDoc);
    onOpenWorkspace?.();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1100,
      background: 'rgba(0,0,0,0.62)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        width: '100%', maxWidth: 720, height: '90vh', maxHeight: 840,
        background: 'var(--bg)', borderRadius: 16,
        border: '1px solid var(--border)',
        boxShadow: '0 32px 80px rgba(0,0,0,0.42)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* 헤더 */}
        <div style={{
          padding: '12px 20px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 12,
          background: 'var(--bg-elev-1)', flexShrink: 0,
        }}>
          <div style={{ flex: 1 }}>
            <div style={{
              fontSize: 10.5, fontWeight: 800, color: 'var(--fg-subtle)',
              textTransform: 'uppercase', letterSpacing: '0.1em',
            }}>Mission Report</div>
            <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>
              {today} 생성
            </div>
          </div>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            padding: '4px 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 700,
            background: statusInfo.bg, color: statusInfo.color,
          }}>{statusInfo.label}</span>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            padding: 4, borderRadius: 6, display: 'flex', color: 'var(--fg-muted)',
          }}>
            <Icon name="x" size={14}/>
          </button>
        </div>

        {/* 보고서 본문 */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px 42px 48px' }}>

          {/* 출처 */}
          {mission?.srcDocTitle && (
            <div style={{ marginBottom: 14 }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '3px 10px', borderRadius: 6,
                background: 'var(--primary-soft)', fontSize: 11,
                color: 'var(--primary-soft-fg)', fontWeight: 500,
              }}>
                <Icon name="file" size={10}/>
                {mission.srcDocEmoji} {mission.srcDocTitle.split(' · ')[0]}
              </span>
            </div>
          )}

          {/* 미션 제목 */}
          <h1 style={{
            fontSize: 27, fontWeight: 800, color: 'var(--fg)',
            letterSpacing: '-0.03em', lineHeight: 1.2, marginBottom: 26,
          }}>{title || <span style={{ opacity: 0.4, fontStyle: 'italic' }}>제목 없음</span>}</h1>

          {/* 메타 그리드 */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
            gap: 16, padding: '18px 20px', borderRadius: 12,
            background: 'var(--bg-elev-1)', border: '1px solid var(--border)',
            marginBottom: 32,
          }}>
            <div>
              <div style={{ fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>상태</div>
              <span style={{
                display: 'inline-block', padding: '3px 10px', borderRadius: 999,
                fontSize: 11.5, fontWeight: 700,
                background: statusInfo.bg, color: statusInfo.color,
              }}>{statusInfo.label}</span>
            </div>

            {dueDate && (
              <div>
                <div style={{ fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>마감일</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)' }}>{dueDate}</div>
              </div>
            )}

            {teamName && (
              <div>
                <div style={{ fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>팀</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)' }}>{teamName}</div>
              </div>
            )}

            {assigneePerson && (
              <div>
                <div style={{ fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>작업자</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Avatar initials={assigneePerson.initials} color={assigneePerson.color} size={16}/>
                  <span style={{ fontSize: 12.5, color: 'var(--fg)', fontWeight: 500 }}>{assigneePerson.name}</span>
                </div>
              </div>
            )}

            {collaborators.length > 0 && (
              <div>
                <div style={{ fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>공동참여</div>
                <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  {collaborators.map(id => {
                    const p = TEAM.find(t => t.id === id);
                    return p ? <Avatar key={id} initials={p.initials} color={p.color} size={18}/> : null;
                  })}
                </div>
              </div>
            )}

            {reviewers.length > 0 && (
              <div>
                <div style={{ fontSize: 9.5, color: 'var(--fg-subtle)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>검토자</div>
                <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  {reviewers.map(id => {
                    const p = TEAM.find(t => t.id === id);
                    return p ? (
                      <span key={id} title={p.name + (approvals[id] ? ' · 승인 완료' : ' · 검토 대기')} style={{ position: 'relative', display: 'inline-flex' }}>
                        <Avatar initials={p.initials} color={p.color} size={18}/>
                        {approvals[id] && (
                          <span style={{
                            position: 'absolute', bottom: -2, right: -2,
                            width: 9, height: 9, borderRadius: '50%',
                            background: 'var(--success)', border: '1.5px solid var(--bg)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}/>
                        )}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 작업 단계 */}
          <div style={{ marginBottom: 32 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16,
            }}>
              <span style={{ width: 3, height: 14, background: 'var(--primary)', borderRadius: 999, display: 'inline-block', flexShrink: 0 }}/>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                작업 단계
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)', opacity: 0.7 }}>{steps.length}개</span>
            </div>

            <div className="v-stack gap-4">
              {steps.map((s, i) => {
                const cc = MISSION_CATEGORY_COLORS[s.category] || '#8E9BB3';
                const hasContent = s.goal || s.description || s.attachments.length > 0;
                return (
                  <div key={s.id} style={{
                    borderRadius: 12, border: '1px solid var(--border)',
                    borderLeft: `4px solid ${cc}`,
                    background: 'var(--bg-elev-1)', overflow: 'hidden',
                  }}>
                    {/* 스텝 헤더 */}
                    <div style={{
                      padding: '12px 18px', borderBottom: hasContent ? '1px solid var(--border)' : 'none',
                      display: 'flex', alignItems: 'center', gap: 8,
                      background: cc + '0A',
                    }}>
                      <span style={{
                        fontSize: 10, fontWeight: 800, color: 'var(--fg-subtle)',
                        textTransform: 'uppercase', letterSpacing: '0.08em',
                      }}>Step {i + 1}</span>
                      <span style={{
                        fontSize: 10.5, fontWeight: 700, padding: '2px 9px',
                        borderRadius: 999, background: cc + '25', color: cc,
                      }}>{s.category}</span>
                      <span style={{
                        flex: 1, fontSize: 14, fontWeight: 700, color: 'var(--fg)',
                        letterSpacing: '-0.01em', marginLeft: 4,
                      }}>
                        {s.goal || <span style={{ opacity: 0.4, fontStyle: 'italic', fontWeight: 400 }}>목표 없음</span>}
                      </span>
                    </div>

                    {hasContent && (
                      <div style={{ padding: '14px 18px' }}>
                        {s.description && (
                          <div style={{
                            fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.78,
                            marginBottom: s.attachments.length > 0 ? 12 : 0,
                            whiteSpace: 'pre-wrap',
                          }}>{s.description}</div>
                        )}
                        {s.attachments.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: s.description ? 0 : 0 }}>
                            {s.attachments.map(att => (
                              <span key={att.id} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '4px 10px', borderRadius: 6,
                                background: 'var(--bg-inset)', border: '1px solid var(--border)',
                                fontSize: 11, color: 'var(--fg-muted)',
                              }}>
                                <Icon name={att.type === 'image' ? 'image' : att.type === 'code' ? 'code' : 'link'} size={10}/>
                                <span className="u-truncate" style={{ maxWidth: 160 }}>{att.name || att.url || '첨부'}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{
            marginBottom: 32,
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--bg-elev-1)',
            overflow: 'hidden',
          }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <Icon name="file" size={13} color="var(--primary)"/>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>Workspace 미션 다시보기 문서</div>
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>
                  배포 후 workspace에서 이 구성으로 표시됩니다.
                </div>
              </div>
              <span style={{
                fontSize: 10.5,
                color: 'var(--fg-subtle)',
                background: 'var(--bg-inset)',
                border: '1px solid var(--border)',
                borderRadius: 999,
                padding: '2px 8px',
              }}>{replayDoc.steps.length} steps</span>
            </div>
            <div style={{ padding: 16 }}>
              <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: 0, marginBottom: 6 }}>
                {replayDoc.title}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.6, marginBottom: 14 }}>
                {replayDoc.summary}
              </div>
              <div className="v-stack gap-2">
                {replayDoc.steps.map((step, idx) => (
                  <div key={step.id} style={{
                    display: 'grid',
                    gridTemplateColumns: '28px 1fr',
                    gap: 10,
                    padding: '9px 10px',
                    borderRadius: 8,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                  }}>
                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--fg-subtle)', fontWeight: 800, paddingTop: 2 }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 3 }}>{step.label}</div>
                      <div style={{
                        fontSize: 11.5,
                        color: 'var(--fg-muted)',
                        lineHeight: 1.55,
                        whiteSpace: 'pre-wrap',
                        maxHeight: 54,
                        overflow: 'hidden',
                      }}>{step.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 검토자 승인 현황 */}
          {reviewers.length > 0 && (
            <div style={{ marginBottom: 28 }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14,
              }}>
                <span style={{ width: 3, height: 14, background: 'var(--success)', borderRadius: 999, display: 'inline-block', flexShrink: 0 }}/>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  검토자 승인 현황
                </span>
              </div>
              <div className="v-stack gap-2">
                {reviewers.map(id => {
                  const p = TEAM.find(t => t.id === id);
                  const approved = !!approvals[id];
                  return p ? (
                    <div key={id} style={{
                      display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px',
                      borderRadius: 10, background: approved ? 'rgba(59,179,113,0.08)' : 'var(--bg-elev-1)',
                      border: `1px solid ${approved ? 'rgba(59,179,113,0.3)' : 'var(--border)'}`,
                      transition: 'all 150ms',
                    }}>
                      <Avatar initials={p.initials} color={p.color} size={20}/>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)' }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{p.role}</div>
                      </div>
                      {approved ? (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '4px 12px', borderRadius: 999,
                          fontSize: 11.5, fontWeight: 600, color: 'var(--success)',
                          background: 'rgba(59,179,113,0.12)',
                        }}>
                          <Icon name="check" size={11} color="var(--success)"/>승인 완료
                        </span>
                      ) : (
                        <span style={{
                          padding: '4px 12px', borderRadius: 999,
                          fontSize: 11, color: 'var(--fg-subtle)',
                          background: 'var(--bg-inset)',
                        }}>검토 대기</span>
                      )}
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          )}

          {/* 보고서 푸터 */}
          <div style={{
            paddingTop: 20, borderTop: '1px solid var(--border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
              보고서 생성: {today}
            </div>
            <button onClick={openWorkspace} style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 30,
              padding: '0 12px',
              borderRadius: 7,
              border: '1px solid var(--primary)',
              background: 'var(--primary-soft)',
              color: 'var(--primary-soft-fg)',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontSize: 12,
              fontWeight: 700,
            }}>
              <Icon name="play" size={12}/>
              Workspace에서 다시보기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- 미션 편집 모달 ----------
const MissionDetailModal = ({ mission, onClose, onOpenWorkspace }) => {
  const initCategory = MISSION_CATEGORY_BY_AGENT[(mission?.agents || [])[0]] || '기타';

  const [title, setTitle]                       = useStateND(mission?.title || '');
  const [steps, setSteps]                       = useStateND(() => buildMissionTemplateSteps(mission, initCategory));
  const [assignee, setAssignee]                 = useStateND(mission?.owner || null);
  const [collaborators, setCollaborators]       = useStateND([]);
  const [reviewers, setReviewers]               = useStateND([]);
  const [approvals, setApprovals]               = useStateND({});
  const [activeStep, setActiveStep]             = useStateND(0);
  const [highlightedStep, setHighlightedStep]   = useStateND(null);
  const [addingAttType, setAddingAttType]       = useStateND(null);
  const [attStepIdx, setAttStepIdx]             = useStateND(null);
  const [linkInput, setLinkInput]               = useStateND('');
  const [codeInput, setCodeInput]               = useStateND('');
  const [status, setStatus]                     = useStateND(mission?.initStatus || 'discuss');
  const [dueDate, setDueDate]                   = useStateND(mission?.due || '');
  const [teamName, setTeamName]                 = useStateND(mission?.teamName || '');
  const [showReport, setShowReport]             = useStateND(false);
  const [showAssigneeMenu, setShowAssigneeMenu] = useStateND(false);
  const [showCollabMenu, setShowCollabMenu]     = useStateND(false);
  const [showReviewerMenu, setShowReviewerMenu] = useStateND(false);
  const [showStatusMenu, setShowStatusMenu]     = useStateND(false);
  const fileInputRef = React.useRef(null);
  const stepRefs     = React.useRef({});

  const allApproved = reviewers.length > 0 && reviewers.every(id => approvals[id]);
  const approvedCount = reviewers.filter(id => approvals[id]).length;
  const suggestedGoals = useMemoND(() => buildSuggestedGoals(mission, initCategory), [mission, initCategory]);
  const replay = buildMissionReplay({ mission, title, steps, assignee, collaborators, reviewers, approvals, status, dueDate, teamName });

  const addSuggestedGoal = (goal) => {
    const newId = `step-${Date.now()}`;
    const newStep = normalizeMissionStep({ ...goal, id: newId }, steps.length, initCategory);
    const newIdx = steps.length;
    setSteps(prev => [...prev, newStep]);
    setActiveStep(newIdx);
    setTimeout(() => flashStep(newIdx, newId), 80);
  };

  const deployMission = () => {
    publishMissionReplay(replay);
    if (status === 'discuss') setStatus('progress');
    setShowReport(true);
  };

  const openWorkspaceWithReplay = () => {
    publishMissionReplay(replay);
    onOpenWorkspace?.();
  };

  const flashStep = (idx, stepId) => {
    setActiveStep(idx);
    setHighlightedStep(idx);
    setTimeout(() => setHighlightedStep(null), 1400);
    setTimeout(() => {
      stepRefs.current[stepId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const toggleReviewer = (id) => {
    setReviewers(prev => {
      const removing = prev.includes(id);
      if (removing) setApprovals(a => { const n = { ...a }; delete n[id]; return n; });
      return removing ? prev.filter(x => x !== id) : [...prev, id];
    });
  };

  const toggleApproval = (id) => {
    setApprovals(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const updateStep = (idx, patch) =>
    setSteps(prev => prev.map((s, i) => i === idx ? { ...s, ...patch } : s));

  const addAttachment = (stepIdx, att) =>
    setSteps(prev => prev.map((s, i) =>
      i === stepIdx ? { ...s, attachments: [...s.attachments, { id: 'att-' + Date.now(), ...att }] } : s
    ));

  const removeAttachment = (stepIdx, attId) =>
    setSteps(prev => prev.map((s, i) =>
      i === stepIdx ? { ...s, attachments: s.attachments.filter(a => a.id !== attId) } : s
    ));

  const addStep = () => {
    const newId  = 'step-' + Date.now();
    const newIdx = steps.length;
    setSteps(prev => [...prev, {
      id: newId, goal: '',
      category: prev[prev.length - 1]?.category || '기타',
      description: '', attachments: [],
    }]);
    setActiveStep(newIdx);
    setTimeout(() => flashStep(newIdx, newId), 80);
  };

  const removeStep = (idx) => {
    if (steps.length <= 1) return;
    setSteps(prev => prev.filter((_, i) => i !== idx));
    setActiveStep(prev => Math.max(0, Math.min(prev, steps.length - 2)));
    setAddingAttType(null);
  };

  const toggleCollaborator = (id) =>
    setCollaborators(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );

  const confirmLink = () => {
    if (linkInput.trim() && attStepIdx !== null) {
      addAttachment(attStepIdx, { type: 'link', url: linkInput.trim(), name: linkInput.trim() });
      setLinkInput('');
    }
    setAddingAttType(null);
    setAttStepIdx(null);
  };

  const confirmCode = () => {
    if (codeInput.trim() && attStepIdx !== null) {
      addAttachment(attStepIdx, { type: 'code', content: codeInput, name: '코드 스니펫' });
      setCodeInput('');
    }
    setAddingAttType(null);
    setAttStepIdx(null);
  };

  const sidebarBtnBase = (active) => ({
    display: 'block', width: '100%', textAlign: 'left',
    padding: '8px 10px', borderRadius: 8, marginBottom: 2,
    background: active ? 'var(--primary-soft)' : 'transparent',
    border: 'none', cursor: 'pointer', fontFamily: 'inherit',
    color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
    transition: 'background 100ms var(--ease)',
  });

  const attBtnBase = (active) => ({
    display: 'inline-flex', alignItems: 'center', gap: 5,
    height: 28, padding: '0 12px', borderRadius: 7,
    fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
    background: active ? 'var(--primary-soft)' : 'var(--bg-inset)',
    border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
    color: active ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
    transition: 'all 100ms var(--ease)',
  });

  const dropdownItem = (active) => ({
    display: 'flex', alignItems: 'center', gap: 8,
    width: '100%', padding: '7px 10px',
    background: active ? 'var(--primary-soft)' : 'transparent',
    border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
    transition: 'background 100ms',
  });

  const iconBtnBase = {
    background: 'none', border: 'none', cursor: 'pointer',
    padding: 4, borderRadius: 6, display: 'flex', alignItems: 'center',
    color: 'var(--fg-subtle)', transition: 'background 100ms',
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.52)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        width: '100%', maxWidth: 920,
        height: '90vh', maxHeight: 760,
        background: 'var(--bg)', borderRadius: 16,
        border: '1px solid var(--border)',
        boxShadow: '0 32px 80px rgba(0,0,0,0.35)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>

        {/* ── 헤더 ── */}
        <div style={{
          padding: '11px 18px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'var(--bg-elev-1)', flexShrink: 0,
        }}>
          <button onClick={onClose} style={iconBtnBase}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-subtle)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}>
            <Icon name="x" size={14}/>
          </button>
          <div style={{ flex: 1, fontSize: 11.5, color: 'var(--fg-subtle)' }}>
            {mission?.srcDocTitle ? (
              <>
                <span>{mission.srcDocEmoji} </span>
                <span>{mission.srcDocTitle.split(' · ')[0]}</span>
                <span style={{ margin: '0 5px', opacity: 0.4 }}>→</span>
                <span>미션 편집</span>
              </>
            ) : '새 미션'}
          </div>
          <div className="h-stack gap-2">
            <Button variant="ghost" size="sm">고정하기</Button>
            <Button variant="secondary" size="sm" onClick={openWorkspaceWithReplay}>워크스페이스 열기</Button>
            {reviewers.length > 0 && !allApproved && (
              <span style={{
                fontSize: 11, color: 'var(--warn)', fontWeight: 500,
                display: 'flex', alignItems: 'center', gap: 4,
              }}>
                <Icon name="clock" size={11} color="var(--warn)"/>
                {approvedCount}/{reviewers.length} 승인
              </span>
            )}
            <Button
              size="sm"
              icon="send"
              disabled={reviewers.length > 0 && !allApproved}
              style={allApproved ? { boxShadow: '0 0 0 3px var(--success-soft)' } : {}}
              onClick={() => { if (!(reviewers.length > 0 && !allApproved)) deployMission(); }}
            >
              {allApproved ? '보고서 확인 ✓' : '미션 배포'}
            </Button>
          </div>
        </div>

        {/* ── 바디 ── */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>

          {/* 좌: 단일 스크롤 패널 (작업자 sticky + 단계 + 팀) */}
          <div style={{
            width: 222, flexShrink: 0, borderRight: '1px solid var(--border)',
            background: 'var(--bg-elev-1)', overflowY: 'auto', position: 'relative',
          }}>

            {/* ── sticky: 팀·작업자·상태·마감일 ── */}
            <div style={{
              position: 'sticky', top: 0, zIndex: 10,
              background: 'var(--bg-elev-1)',
              borderBottom: '1px solid var(--border)',
              padding: '14px 12px 16px',
            }}>

              {/* ① 팀 이름 */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 9,
                marginBottom: 14, paddingBottom: 14,
                borderBottom: '1px solid var(--border)',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 9, flexShrink: 0,
                  background: teamName ? 'var(--primary-soft)' : 'var(--bg-inset)',
                  border: `1px solid ${teamName ? 'transparent' : 'var(--border)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 200ms',
                }}>
                  <Icon name="users" size={15} color={teamName ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)'}/>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 9, fontWeight: 700, color: 'var(--fg-subtle)',
                    textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 3,
                  }}>팀 이름</div>
                  <input
                    value={teamName}
                    onChange={e => setTeamName(e.target.value)}
                    placeholder="팀 이름 입력..."
                    style={{
                      width: '100%', border: 'none', outline: 'none', background: 'transparent',
                      fontSize: 13.5, fontWeight: 700, color: 'var(--fg)',
                      fontFamily: 'inherit', boxSizing: 'border-box',
                      letterSpacing: '-0.01em',
                    }}
                  />
                </div>
              </div>

              {/* ② 작업자와 역할 */}
              <div style={{ marginBottom: 12 }}>
                <div style={{
                  fontSize: 9, fontWeight: 700, color: 'var(--fg-subtle)',
                  textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 6,
                }}>작업자</div>
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => { setShowAssigneeMenu(p => !p); setShowCollabMenu(false); setShowReviewerMenu(false); setShowStatusMenu(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 9,
                      width: '100%', padding: '7px 9px', borderRadius: 8,
                      background: 'var(--bg-inset)', border: '1px solid var(--border)',
                      cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                      transition: 'border-color 100ms',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-strong)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
                  >
                    {assignee ? (() => {
                      const p = TEAM.find(t => t.id === assignee);
                      return p ? (
                        <>
                          <Avatar initials={p.initials} color={p.color} size={26}/>
                          <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--fg)', lineHeight: 1.3 }}>{p.name}</div>
                            <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 1 }}>{p.role}</div>
                          </div>
                          <Icon name="chevronDown" size={11} color="var(--fg-subtle)"/>
                        </>
                      ) : null;
                    })() : (
                      <>
                        <div style={{
                          width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                          background: 'var(--bg-elev-2)', border: '1.5px dashed var(--border)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Icon name="plus" size={12} color="var(--fg-subtle)"/>
                        </div>
                        <span style={{ flex: 1, fontSize: 12, color: 'var(--fg-subtle)' }}>담당자 지정</span>
                        <Icon name="chevronDown" size={11} color="var(--fg-subtle)"/>
                      </>
                    )}
                  </button>
                  {showAssigneeMenu && (
                    <div style={{
                      position: 'absolute', top: '100%', left: 0, right: 0,
                      background: 'var(--bg-elev-2)', border: '1px solid var(--border)',
                      borderRadius: 9, boxShadow: '0 8px 28px rgba(0,0,0,0.22)',
                      zIndex: 30, marginTop: 4, overflow: 'hidden',
                    }}>
                      {TEAM.map(p => (
                        <button key={p.id} onClick={() => { setAssignee(p.id); setShowAssigneeMenu(false); }}
                                style={{ ...dropdownItem(assignee === p.id), padding: '8px 10px' }}
                                onMouseEnter={e => { if (assignee !== p.id) e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                                onMouseLeave={e => { if (assignee !== p.id) e.currentTarget.style.background = 'transparent'; }}>
                          <Avatar initials={p.initials} color={p.color} size={20}/>
                          <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                            <div style={{ fontSize: 12, color: 'var(--fg)', fontWeight: 500 }}>{p.name}</div>
                            <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{p.role}</div>
                          </div>
                          {assignee === p.id && <Icon name="check" size={11} color="var(--primary)"/>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ③ 작업 상태 */}
              <div style={{ marginBottom: 12 }}>
                <div style={{
                  fontSize: 9, fontWeight: 700, color: 'var(--fg-subtle)',
                  textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 6,
                }}>작업 상태</div>
                <div style={{ position: 'relative' }}>
                  {(() => {
                    const st = MISSION_STATUSES.find(s => s.id === status) || MISSION_STATUSES[0];
                    return (
                      <button
                        onClick={() => { setShowStatusMenu(p => !p); setShowAssigneeMenu(false); setShowCollabMenu(false); setShowReviewerMenu(false); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 8,
                          width: '100%', padding: '8px 10px', borderRadius: 8,
                          border: `1px solid ${st.color}55`,
                          background: st.bg, cursor: 'pointer',
                          fontFamily: 'inherit', textAlign: 'left', transition: 'all 100ms',
                        }}
                      >
                        <span style={{
                          width: 8, height: 8, borderRadius: '50%',
                          background: st.color, flexShrink: 0,
                          boxShadow: `0 0 0 3px ${st.color}30`,
                        }}/>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: st.color }}>{st.label}</div>
                          <div style={{ fontSize: 10.5, color: st.color, opacity: 0.75, marginTop: 1 }}>{st.desc}</div>
                        </div>
                        <Icon name="chevronDown" size={11} color={st.color}/>
                      </button>
                    );
                  })()}
                  {showStatusMenu && (
                    <div style={{
                      position: 'absolute', top: '100%', left: 0, right: 0,
                      background: 'var(--bg-elev-2)', border: '1px solid var(--border)',
                      borderRadius: 9, boxShadow: '0 8px 28px rgba(0,0,0,0.22)',
                      zIndex: 30, marginTop: 4, overflow: 'hidden',
                    }}>
                      {MISSION_STATUSES.map(s => (
                        <button key={s.id} onClick={() => { setStatus(s.id); setShowStatusMenu(false); }}
                                style={{
                                  ...dropdownItem(status === s.id),
                                  padding: '8px 12px',
                                  background: status === s.id ? s.bg : 'transparent',
                                }}
                                onMouseEnter={e => { if (status !== s.id) e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                                onMouseLeave={e => { if (status !== s.id) e.currentTarget.style.background = 'transparent'; }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }}/>
                          <div style={{ flex: 1, textAlign: 'left' }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: s.color }}>{s.label}</div>
                            <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 1 }}>{s.desc}</div>
                          </div>
                          {status === s.id && <Icon name="check" size={11} color={s.color}/>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ④ 마감일 */}
              <div>
                <div style={{
                  fontSize: 9, fontWeight: 700, color: 'var(--fg-subtle)',
                  textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 6,
                }}>마감일</div>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 7,
                  padding: '7px 10px', borderRadius: 8,
                  background: dueDate ? 'var(--bg-inset)' : 'transparent',
                  border: `1px solid ${dueDate ? 'var(--border)' : 'var(--border)'}`,
                  transition: 'all 100ms',
                }}>
                  <Icon name="clock" size={13} color={dueDate ? 'var(--fg-muted)' : 'var(--fg-subtle)'}/>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    style={{
                      flex: 1, border: 'none', outline: 'none',
                      background: 'transparent', color: dueDate ? 'var(--fg)' : 'var(--fg-subtle)',
                      fontSize: 12, fontFamily: 'inherit', cursor: 'pointer',
                      fontWeight: dueDate ? 500 : 400,
                    }}
                    onFocus={e => { e.target.parentElement.style.borderColor = 'var(--primary)'; }}
                    onBlur={e => { e.target.parentElement.style.borderColor = 'var(--border)'; }}
                  />
                </div>
              </div>
            </div>

            {/* ── 작업 단계 ── */}
            <div style={{ padding: '14px 10px 6px' }}>
              <div style={{
                fontSize: 9.5, fontWeight: 700, color: 'var(--fg-subtle)',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                paddingLeft: 10, marginBottom: 8,
              }}>작업 단계</div>

              {steps.map((s, i) => {
                const cc = MISSION_CATEGORY_COLORS[s.category] || '#8E9BB3';
                const isActive = activeStep === i;
                return (
                  <button key={s.id} onClick={() => flashStep(i, s.id)} style={sidebarBtnBase(isActive)}
                    onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                    onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>
                    <div style={{
                      fontSize: 9.5, fontWeight: 700, letterSpacing: '0.06em',
                      color: isActive ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                      marginBottom: 2, textTransform: 'uppercase',
                    }}>
                      Step {i + 1}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: isActive ? 'var(--primary-soft-fg)' : 'var(--fg)' }}
                         className="u-truncate">
                      {s.goal || <span style={{ opacity: 0.45, fontStyle: 'italic' }}>목표 없음</span>}
                    </div>
                    {s.category && (
                      <span style={{
                        display: 'inline-block', marginTop: 5,
                        fontSize: 9.5, fontWeight: 600, padding: '1px 7px',
                        borderRadius: 999, background: cc + '28', color: cc,
                      }}>{s.category}</span>
                    )}
                  </button>
                );
              })}

              <button onClick={addStep} style={{
                display: 'flex', alignItems: 'center', gap: 5,
                width: '100%', padding: '7px 10px', borderRadius: 8, marginTop: 4,
                background: 'none', border: '1px dashed var(--border)',
                color: 'var(--fg-subtle)', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: 11.5,
                transition: 'border-color 100ms, color 100ms',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary-soft-fg)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--fg-subtle)'; }}>
                <Icon name="plus" size={11}/>단계 추가
              </button>
            </div>

            {/* ── 공동 참여자 ── */}
            <div style={{ padding: '14px 12px 6px', borderTop: '1px solid var(--border)', marginTop: 10 }}>
              <div style={{
                fontSize: 9.5, fontWeight: 700, color: 'var(--fg-subtle)',
                textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 9,
              }}>공동 참여자</div>

              {collaborators.length > 0 && (
                <div className="v-stack gap-1" style={{ marginBottom: 8 }}>
                  {collaborators.map(id => {
                    const p = TEAM.find(t => t.id === id);
                    return p ? (
                      <div key={id} style={{
                        display: 'flex', alignItems: 'center', gap: 7,
                        padding: '5px 8px', borderRadius: 7,
                        background: 'var(--bg-inset)',
                      }}>
                        <Avatar initials={p.initials} color={p.color} size={16}/>
                        <span style={{ fontSize: 11.5, color: 'var(--fg)', flex: 1 }}>{p.name}</span>
                        <button onClick={() => toggleCollaborator(id)} style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          padding: 2, borderRadius: 4, color: 'var(--fg-subtle)',
                          display: 'flex', transition: 'color 100ms',
                        }}
                          onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; }}
                          onMouseLeave={e => { e.currentTarget.style.color = 'var(--fg-subtle)'; }}>
                          <Icon name="x" size={11}/>
                        </button>
                      </div>
                    ) : null;
                  })}
                </div>
              )}

              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => { setShowCollabMenu(p => !p); setShowAssigneeMenu(false); setShowReviewerMenu(false); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 5,
                    width: '100%', padding: '5px 8px', borderRadius: 7,
                    background: 'none', border: '1px dashed var(--border)',
                    color: 'var(--fg-subtle)', cursor: 'pointer',
                    fontFamily: 'inherit', fontSize: 11.5, transition: 'all 100ms',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary-soft-fg)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--fg-subtle)'; }}>
                  <Icon name="plus" size={11}/>참여자 추가
                </button>
                {showCollabMenu && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0,
                    background: 'var(--bg-elev-2)', border: '1px solid var(--border)',
                    borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
                    zIndex: 30, marginTop: 4, overflow: 'hidden',
                  }}>
                    {TEAM.filter(p => p.id !== assignee && !reviewers.includes(p.id)).map(p => (
                      <button key={p.id} onClick={() => toggleCollaborator(p.id)}
                              style={dropdownItem(collaborators.includes(p.id))}
                              onMouseEnter={e => { if (!collaborators.includes(p.id)) e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                              onMouseLeave={e => { if (!collaborators.includes(p.id)) e.currentTarget.style.background = 'transparent'; }}>
                        <Avatar initials={p.initials} color={p.color} size={15}/>
                        <span style={{ fontSize: 11.5, color: 'var(--fg)', flex: 1 }}>{p.name}</span>
                        {collaborators.includes(p.id) && <Icon name="check" size={10} color="var(--primary)"/>}
                      </button>
                    ))}
                    {TEAM.filter(p => p.id !== assignee && !reviewers.includes(p.id)).length === 0 && (
                      <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--fg-subtle)', textAlign: 'center' }}>
                        추가할 수 있는 팀원이 없어요
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ── 검토자 ── */}
            <div style={{ padding: '14px 12px 18px', borderTop: '1px solid var(--border)', marginTop: 10 }}>
              <div className="h-stack between" style={{ marginBottom: 9 }}>
                <div style={{
                  fontSize: 9.5, fontWeight: 700, color: 'var(--fg-subtle)',
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                }}>검토자</div>
                {reviewers.length > 0 && (
                  <span style={{
                    fontSize: 10, fontWeight: 600,
                    color: allApproved ? 'var(--success)' : 'var(--fg-subtle)',
                  }}>
                    {approvedCount}/{reviewers.length}
                  </span>
                )}
              </div>

              {reviewers.length === 0 && (
                <div style={{
                  padding: '8px 10px', borderRadius: 7, marginBottom: 8,
                  background: 'var(--bg-subtle)',
                  fontSize: 11, color: 'var(--fg-subtle)', lineHeight: 1.5,
                }}>
                  검토자를 지정하면 모든 승인 후 배포가 활성화됩니다.
                </div>
              )}

              {reviewers.length > 0 && (
                <div className="v-stack gap-1" style={{ marginBottom: 8 }}>
                  {reviewers.map(id => {
                    const p = TEAM.find(t => t.id === id);
                    const approved = !!approvals[id];
                    return p ? (
                      <div key={id} style={{
                        display: 'flex', alignItems: 'center', gap: 7,
                        padding: '6px 8px', borderRadius: 8,
                        background: approved ? 'rgba(59,179,113,0.08)' : 'var(--bg-inset)',
                        border: `1px solid ${approved ? 'rgba(59,179,113,0.3)' : 'var(--border)'}`,
                        transition: 'all 150ms',
                      }}>
                        <Avatar initials={p.initials} color={p.color} size={16}/>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 11.5, color: 'var(--fg)', fontWeight: 500 }}>{p.name}</div>
                          <div style={{ fontSize: 10, color: approved ? 'var(--success)' : 'var(--fg-subtle)', marginTop: 1 }}>
                            {approved ? '승인 완료' : '검토 대기'}
                          </div>
                        </div>
                        <button
                          onClick={() => toggleApproval(id)}
                          title={approved ? '승인 취소' : '승인하기'}
                          style={{
                            width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                            border: `1.5px solid ${approved ? 'var(--success)' : 'var(--border-strong)'}`,
                            background: approved ? 'var(--success)' : 'transparent',
                            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            transition: 'all 150ms',
                          }}
                          onMouseEnter={e => { if (!approved) { e.currentTarget.style.borderColor = 'var(--success)'; e.currentTarget.style.background = 'rgba(59,179,113,0.12)'; } }}
                          onMouseLeave={e => { if (!approved) { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.background = 'transparent'; } }}
                        >
                          {approved && <Icon name="check" size={11} color="#fff"/>}
                        </button>
                        <button onClick={() => toggleReviewer(id)} style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          padding: 2, borderRadius: 4, color: 'var(--fg-subtle)',
                          display: 'flex', transition: 'color 100ms',
                        }}
                          onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; }}
                          onMouseLeave={e => { e.currentTarget.style.color = 'var(--fg-subtle)'; }}>
                          <Icon name="x" size={10}/>
                        </button>
                      </div>
                    ) : null;
                  })}
                </div>
              )}

              {allApproved && reviewers.length > 0 && (
                <div style={{
                  padding: '7px 10px', borderRadius: 7, marginBottom: 8,
                  background: 'rgba(59,179,113,0.1)', border: '1px solid rgba(59,179,113,0.3)',
                  fontSize: 11, color: 'var(--success)', fontWeight: 500,
                  display: 'flex', alignItems: 'center', gap: 5,
                }}>
                  <Icon name="check" size={11} color="var(--success)"/>
                  전원 승인 — 배포 가능
                </div>
              )}

              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => { setShowReviewerMenu(p => !p); setShowAssigneeMenu(false); setShowCollabMenu(false); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 5,
                    width: '100%', padding: '5px 8px', borderRadius: 7,
                    background: 'none', border: '1px dashed var(--border)',
                    color: 'var(--fg-subtle)', cursor: 'pointer',
                    fontFamily: 'inherit', fontSize: 11.5, transition: 'all 100ms',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary-soft-fg)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--fg-subtle)'; }}>
                  <Icon name="plus" size={11}/>검토자 지정
                </button>
                {showReviewerMenu && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0,
                    background: 'var(--bg-elev-2)', border: '1px solid var(--border)',
                    borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
                    zIndex: 30, marginTop: 4, overflow: 'hidden',
                  }}>
                    {TEAM.filter(p => p.id !== assignee && !collaborators.includes(p.id)).map(p => (
                      <button key={p.id} onClick={() => toggleReviewer(p.id)}
                              style={dropdownItem(reviewers.includes(p.id))}
                              onMouseEnter={e => { if (!reviewers.includes(p.id)) e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                              onMouseLeave={e => { if (!reviewers.includes(p.id)) e.currentTarget.style.background = 'transparent'; }}>
                        <Avatar initials={p.initials} color={p.color} size={15}/>
                        <span style={{ fontSize: 11.5, color: 'var(--fg)', flex: 1 }}>{p.name}</span>
                        <span style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>{p.role}</span>
                        {reviewers.includes(p.id) && <Icon name="check" size={10} color="var(--primary)"/>}
                      </button>
                    ))}
                    {TEAM.filter(p => p.id !== assignee && !collaborators.includes(p.id)).length === 0 && (
                      <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--fg-subtle)', textAlign: 'center' }}>
                        추가할 수 있는 팀원이 없어요
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 우: 문서 편집기 */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
            <style>{`
              @keyframes step-highlight {
                0%, 12% { background: var(--primary-soft); }
                100%     { background: transparent; }
              }
              .step-hl { animation: step-highlight 1400ms ease-out forwards; border-radius: 12px; }
            `}</style>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              <div style={{ maxWidth: 680, margin: '0 auto', padding: '36px 44px 72px' }}>

                {/* 문서 상단: 출처 + 에이전트 */}
                <div className="h-stack gap-2" style={{ marginBottom: 18, flexWrap: 'wrap' }}>
                  {mission?.srcDocTitle && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      padding: '3px 10px', borderRadius: 6,
                      background: 'var(--primary-soft)', fontSize: 11,
                      color: 'var(--primary-soft-fg)', fontWeight: 500,
                    }}>
                      <Icon name="file" size={10}/>
                      {mission.srcDocEmoji} {mission.srcDocTitle.split(' · ')[0]}
                    </span>
                  )}
                  {(mission?.agents || []).map(a => <AgentAvatar key={a} kind={a} size={14}/>)}
                </div>

                {/* 미션 제목 */}
                <textarea
                  value={title}
                  onChange={e => {
                    setTitle(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = e.target.scrollHeight + 'px';
                  }}
                  placeholder="미션 제목..."
                  rows={1}
                  style={{
                    width: '100%', border: 'none', outline: 'none', resize: 'none',
                    fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em',
                    color: 'var(--fg)', background: 'transparent',
                    fontFamily: 'inherit', lineHeight: 1.2, padding: 0,
                    boxSizing: 'border-box', overflow: 'hidden', marginBottom: 18,
                  }}
                />

                {/* 메타 인라인 표시 */}
                <div style={{
                  display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center',
                  marginBottom: 28, paddingBottom: 22,
                  borderBottom: '2px solid var(--border)',
                }}>
                  {(() => {
                    const st = MISSION_STATUSES.find(x => x.id === status);
                    return st ? (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
                        background: st.bg, color: st.color,
                      }}>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: st.color, flexShrink: 0 }}/>
                        {st.label}
                      </span>
                    ) : null;
                  })()}
                  {dueDate && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '3px 10px', borderRadius: 999, fontSize: 11,
                      background: 'var(--bg-elev-2)', border: '1px solid var(--border)', color: 'var(--fg-muted)',
                    }}>
                      <Icon name="clock" size={10} color="var(--fg-subtle)"/>{dueDate}
                    </span>
                  )}
                  {teamName && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '3px 10px', borderRadius: 999, fontSize: 11,
                      background: 'var(--bg-elev-2)', border: '1px solid var(--border)', color: 'var(--fg-muted)',
                    }}>{teamName}</span>
                  )}
                  {assignee && (() => {
                    const p = TEAM.find(t => t.id === assignee);
                    return p ? (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '2px 9px 2px 4px', borderRadius: 999, fontSize: 11,
                        background: 'var(--bg-elev-2)', border: '1px solid var(--border)', color: 'var(--fg-muted)',
                      }}>
                        <Avatar initials={p.initials} color={p.color} size={14}/>{p.name}
                      </span>
                    ) : null;
                  })()}
                  {reviewers.length > 0 && (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      padding: '3px 10px', borderRadius: 999, fontSize: 11,
                      background: allApproved ? 'rgba(59,179,113,0.12)' : 'var(--bg-elev-2)',
                      border: `1px solid ${allApproved ? 'rgba(59,179,113,0.35)' : 'var(--border)'}`,
                      color: allApproved ? 'var(--success)' : 'var(--fg-muted)',
                      fontWeight: allApproved ? 600 : 400,
                    }}>
                      {allApproved ? <Icon name="check" size={10} color="var(--success)"/> : <Icon name="clock" size={10} color="var(--fg-subtle)"/>}
                      검토 {approvedCount}/{reviewers.length}
                    </span>
                  )}
                </div>

                {/* 원문 컨텍스트 인용 */}
                {(mission?.srcContext || []).length > 0 && (
                  <div style={{
                    borderLeft: '3px solid var(--primary)', borderRadius: '0 8px 8px 0',
                    padding: '10px 16px', marginBottom: 30,
                    background: 'var(--primary-soft)',
                  }}>
                    <div style={{
                      fontSize: 9.5, fontWeight: 700, color: 'var(--primary-soft-fg)',
                      textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 7,
                      display: 'flex', alignItems: 'center', gap: 5,
                    }}>
                      <Icon name="file" size={10} color="var(--primary-soft-fg)"/>원문 컨텍스트
                    </div>
                    {mission.srcContext.map((block, bi) => (
                      <div key={block.id || bi} style={{
                        fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.7,
                        fontWeight: (block.type === 'h1' || block.type === 'h2') ? 600 : 400,
                        marginBottom: 2,
                      }}>{block.text}</div>
                    ))}
                  </div>
                )}

                <div style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  background: 'var(--bg-elev-1)',
                  marginBottom: 28,
                  overflow: 'hidden',
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '12px 14px',
                    borderBottom: '1px solid var(--border)',
                  }}>
                    <Icon name="sparkles" size={13} color="var(--primary)"/>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 800 }}>보고서 템플릿 목표 추가</div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2 }}>
                        Active Docs와 협업 분석에서 추출한 목표를 미션 다시보기 단계로 추가합니다.
                      </div>
                    </div>
                    <span style={{
                      fontSize: 10.5,
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: 'var(--bg-inset)',
                      border: '1px solid var(--border)',
                      color: 'var(--fg-subtle)',
                    }}>Template</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8, padding: 12 }}>
                    {suggestedGoals.map((goal, idx) => {
                      const cc = MISSION_CATEGORY_COLORS[goal.category] || '#8E9BB3';
                      return (
                        <button key={`${goal.goal}-${idx}`} onClick={() => addSuggestedGoal(goal)} style={{
                          textAlign: 'left',
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          background: 'var(--bg)',
                          color: 'inherit',
                          padding: '10px 11px',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = cc; e.currentTarget.style.background = `${cc}0A`; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg)'; }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: cc, flexShrink: 0 }}/>
                            <span style={{ fontSize: 10.5, fontWeight: 800, color: cc }}>{goal.category}</span>
                            <Icon name="plus" size={10} color="var(--fg-subtle)"/>
                          </div>
                          <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.4, marginBottom: 4 }}>{goal.goal}</div>
                          <div style={{ fontSize: 11, color: 'var(--fg-subtle)', lineHeight: 1.45 }}>{goal.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 단계 인라인 블록 */}
                {steps.map((s, i) => {
                  const cc = MISSION_CATEGORY_COLORS[s.category] || '#8E9BB3';
                  const isAtt = attStepIdx === i;

                  return (
                    <div
                      key={s.id}
                      ref={el => { stepRefs.current[s.id] = el; }}
                      className={highlightedStep === i ? 'step-hl' : ''}
                      style={{ padding: '4px 16px 4px', marginBottom: 0 }}
                    >
                      {i > 0 && (
                        <div style={{ height: 1, background: 'var(--border)', margin: '20px 0 24px', opacity: 0.6 }}/>
                      )}

                      {/* 단계 번호 + 목표 입력 + 범주 */}
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 8 }}>
                        <span className="mono" style={{
                          fontSize: 11.5, fontWeight: 800, color: cc,
                          letterSpacing: '0.04em', paddingTop: 4,
                          minWidth: 28, flexShrink: 0,
                          opacity: 0.85,
                        }}>§{i+1}</span>

                        <input
                          value={s.goal}
                          onChange={e => updateStep(i, { goal: e.target.value })}
                          placeholder={`Step ${i + 1} 목표를 입력하세요`}
                          style={{
                            flex: 1, border: 'none', outline: 'none', background: 'transparent',
                            fontFamily: 'inherit', fontSize: 18, fontWeight: 700,
                            color: 'var(--fg)', letterSpacing: '-0.01em', boxSizing: 'border-box',
                          }}
                        />

                        <div style={{ display: 'flex', gap: 3, flexShrink: 0, flexWrap: 'wrap', maxWidth: 190, justifyContent: 'flex-end', paddingTop: 3 }}>
                          {MISSION_CATEGORIES.map(cat => {
                            const catC = MISSION_CATEGORY_COLORS[cat] || '#8E9BB3';
                            const isAct = s.category === cat;
                            return (
                              <button key={cat} onClick={() => updateStep(i, { category: cat })} style={{
                                height: 19, padding: '0 6px', borderRadius: 999, fontSize: 9.5,
                                fontWeight: isAct ? 700 : 400, cursor: 'pointer', fontFamily: 'inherit',
                                border: `1px solid ${isAct ? catC : 'var(--border)'}`,
                                background: isAct ? catC + '22' : 'transparent',
                                color: isAct ? catC : 'var(--fg-subtle)',
                                transition: 'all 80ms',
                              }}>{cat}</button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 상세 설명 — 산문 스타일 */}
                      <div style={{ paddingLeft: 40 }}>
                        <textarea
                          value={s.description}
                          onChange={e => {
                            updateStep(i, { description: e.target.value });
                            e.target.style.height = 'auto';
                            e.target.style.height = Math.max(72, e.target.scrollHeight) + 'px';
                          }}
                          placeholder="이 단계에 대한 상세 설명을 자유롭게 서술하세요. 목표 달성 방법, 고려사항, 제약 조건 등."
                          rows={3}
                          style={{
                            display: 'block', width: '100%', border: 'none', outline: 'none',
                            resize: 'none', background: 'transparent', fontFamily: 'inherit',
                            boxSizing: 'border-box', fontSize: 13.5, lineHeight: 1.82,
                            color: 'var(--fg)', minHeight: 72, caretColor: 'var(--primary)',
                          }}
                        />

                        {/* 첨부 칩 */}
                        {s.attachments.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                            {s.attachments.map(att => (
                              <span key={att.id} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '3px 7px 3px 6px', borderRadius: 6,
                                background: 'var(--bg-inset)', border: '1px solid var(--border)',
                                fontSize: 11, color: 'var(--fg-muted)',
                              }}>
                                <Icon name={att.type === 'image' ? 'image' : att.type === 'code' ? 'code' : 'link'} size={10}/>
                                <span className="u-truncate" style={{ maxWidth: 130 }}>{att.name || att.url}</span>
                                <button onClick={() => removeAttachment(i, att.id)} style={{
                                  background: 'none', border: 'none', cursor: 'pointer',
                                  padding: 1, display: 'flex', color: 'var(--fg-subtle)', borderRadius: 3,
                                }}><Icon name="x" size={10}/></button>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* 링크 인라인 입력 */}
                        {isAtt && addingAttType === 'link' && (
                          <div style={{
                            display: 'flex', gap: 6, marginBottom: 8, alignItems: 'center',
                            padding: '6px 10px', borderRadius: 8,
                            background: 'var(--bg-inset)', border: '1px solid var(--primary)',
                          }}>
                            <Icon name="link" size={11} color="var(--fg-subtle)"/>
                            <input autoFocus value={linkInput} onChange={e => setLinkInput(e.target.value)}
                              placeholder="https://..." style={{
                                flex: 1, border: 'none', outline: 'none', fontSize: 12.5,
                                background: 'transparent', fontFamily: 'inherit', color: 'var(--fg)',
                              }}
                              onKeyDown={e => {
                                if (e.key === 'Enter') confirmLink();
                                if (e.key === 'Escape') { setAddingAttType(null); setAttStepIdx(null); setLinkInput(''); }
                              }}
                            />
                            <button onClick={confirmLink} style={{
                              height: 22, padding: '0 9px', borderRadius: 5, fontSize: 11,
                              background: 'var(--primary-soft)', border: '1px solid var(--primary)',
                              color: 'var(--primary-soft-fg)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500,
                            }}>추가</button>
                            <button onClick={() => { setAddingAttType(null); setAttStepIdx(null); setLinkInput(''); }} style={{
                              background: 'none', border: 'none', cursor: 'pointer', padding: 2,
                              display: 'flex', color: 'var(--fg-subtle)',
                            }}><Icon name="x" size={12}/></button>
                          </div>
                        )}

                        {/* 코드 인라인 입력 */}
                        {isAtt && addingAttType === 'code' && (
                          <div style={{ marginBottom: 8, borderRadius: 8, background: 'var(--bg-inset)', border: '1px solid var(--primary)', overflow: 'hidden' }}>
                            <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-1)', display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Icon name="code" size={11} color="var(--fg-subtle)"/>
                              <span style={{ fontSize: 11, color: 'var(--fg-subtle)', flex: 1 }}>코드 스니펫</span>
                              <button onClick={confirmCode} style={{
                                height: 20, padding: '0 8px', borderRadius: 4, fontSize: 10.5,
                                background: 'var(--primary-soft)', border: '1px solid var(--primary)',
                                color: 'var(--primary-soft-fg)', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500,
                              }}>추가</button>
                              <button onClick={() => { setAddingAttType(null); setAttStepIdx(null); setCodeInput(''); }} style={{
                                background: 'none', border: 'none', cursor: 'pointer', padding: 2,
                                display: 'flex', color: 'var(--fg-subtle)',
                              }}><Icon name="x" size={11}/></button>
                            </div>
                            <textarea autoFocus className="mono" value={codeInput} onChange={e => setCodeInput(e.target.value)}
                              placeholder="// 코드를 입력하세요..." rows={4} style={{
                                display: 'block', width: '100%', border: 'none', outline: 'none',
                                padding: '10px 12px', fontSize: 11.5, lineHeight: 1.65, background: 'transparent',
                                resize: 'vertical', fontFamily: 'var(--font-mono, monospace)',
                                color: 'var(--fg)', boxSizing: 'border-box',
                              }}
                            />
                          </div>
                        )}

                        {/* 첨부 추가 + 단계 삭제 */}
                        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }}
                          onChange={e => {
                            const f = e.target.files[0];
                            if (f && attStepIdx !== null) addAttachment(attStepIdx, { type: 'image', name: f.name });
                            e.target.value = ''; setAddingAttType(null); setAttStepIdx(null);
                          }}
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginTop: 4 }}>
                          {[
                            { type: 'image', icon: 'image', label: '이미지', onClick: () => { setAttStepIdx(i); fileInputRef.current?.click(); } },
                            { type: 'link',  icon: 'link',  label: '링크',   onClick: () => { setAttStepIdx(i); setAddingAttType(isAtt && addingAttType === 'link' ? null : 'link'); setCodeInput(''); } },
                            { type: 'code',  icon: 'code',  label: '코드',   onClick: () => { setAttStepIdx(i); setAddingAttType(isAtt && addingAttType === 'code' ? null : 'code'); setLinkInput(''); } },
                          ].map(btn => {
                            const isBtnActive = isAtt && addingAttType === btn.type;
                            return (
                              <button key={btn.type} onClick={btn.onClick} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                height: 26, padding: '0 9px', borderRadius: 6, fontSize: 11, fontWeight: 500,
                                background: isBtnActive ? 'var(--primary-soft)' : 'transparent',
                                border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                                color: isBtnActive ? 'var(--primary-soft-fg)' : 'var(--fg-subtle)',
                                transition: 'all 100ms',
                              }}
                                onMouseEnter={e => { if (!isBtnActive) e.currentTarget.style.background = 'var(--bg-subtle)'; }}
                                onMouseLeave={e => { if (!isBtnActive) e.currentTarget.style.background = 'transparent'; }}>
                                <Icon name={btn.icon} size={11}/>{btn.label}
                              </button>
                            );
                          })}
                          <div style={{ flex: 1 }}/>
                          {steps.length > 1 && (
                            <button onClick={() => removeStep(i)} style={{
                              display: 'inline-flex', alignItems: 'center', gap: 3,
                              height: 24, padding: '0 8px', borderRadius: 6, fontSize: 11,
                              background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                              color: 'var(--fg-subtle)', transition: 'color 100ms',
                            }}
                              onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; }}
                              onMouseLeave={e => { e.currentTarget.style.color = 'var(--fg-subtle)'; }}>
                              <Icon name="minus" size={11}/>단계 삭제
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* 단계 추가 블록 */}
                <div style={{ paddingLeft: 16, marginTop: 20 }}>
                  <button onClick={addStep} style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    width: '100%', padding: '14px 20px', borderRadius: 10,
                    border: '1.5px dashed var(--border)', background: 'transparent',
                    color: 'var(--fg-subtle)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13,
                    transition: 'all 120ms var(--ease)',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.color = 'var(--primary-soft-fg)'; e.currentTarget.style.background = 'var(--primary-soft)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--fg-subtle)'; e.currentTarget.style.background = 'transparent'; }}>
                    <Icon name="plus" size={14}/>새 단계 추가
                  </button>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>

      {showReport && (
        <MissionReportModal
          title={title}
          steps={steps}
          assignee={assignee}
          collaborators={collaborators}
          reviewers={reviewers}
          approvals={approvals}
          status={status}
          dueDate={dueDate}
          teamName={teamName}
          mission={mission}
          replay={replay}
          onClose={() => setShowReport(false)}
          onOpenWorkspace={openWorkspaceWithReplay}
        />
      )}
    </div>
  );
};

const DashboardNotion = ({ onNewMission }) => {
  const [editingMission, setEditingMission] = useStateND(null);
  const [activeDoc, setActiveDoc] = useStateND(DOCS[0].id);
  const [missions, setMissions] = useStateND([
    { id: 'X-001', title: '결제 모듈 PRD 작성', lane: 'others', assignee: 'js', source: 'doc', fromDoc: 'Sprint Notes', fromDocId: 'd-sprint', blockId: 's-b7', suggestedAgents: ['spec','doc'], eta: '2d', due: '2026-05-28' },
    { id: 'X-002', title: '로그인 와이어 v3 → 고해상도', lane: 'others', assignee: 'mk', source: 'doc', fromDoc: 'Sprint Notes', fromDocId: 'd-sprint', blockId: 's-b13', suggestedAgents: ['design'], eta: '1.5d', due: '2026-06-01' },
    { id: 'X-003', title: 'iOS 푸시 권한 플로우 디자인', lane: 'mine', assignee: 'ys', source: 'manual', suggestedAgents: ['design'], eta: '1d', due: '2026-05-29' },
    { id: 'X-004', title: 'webhook 멱등성 처리 구현', lane: 'others', assignee: 'ps', source: 'doc', fromDoc: '결제 모듈 PRD', fromDocId: 'd-prd', blockId: 'p-b11', suggestedAgents: ['code'], eta: '1.5d', due: '2026-05-30' },
    { id: 'X-005', title: '온보딩 카피 톤 분석', lane: 'others', assignee: 'yc', source: 'doc', fromDoc: 'Design Brief', fromDocId: 'd-brief', blockId: 'b-b6', suggestedAgents: ['doc'], eta: '0.5d', due: '2026-06-02' },
  ]);

  const [extractedIds, setExtractedIds] = useStateND(new Set());
  const [hoverId, setHoverId] = useStateND(null);
  const [draggedId, setDraggedId] = useStateND(null);
  const [dragOverLane, setDragOverLane] = useStateND(null);
  const [flashId, setFlashId] = useStateND(null);
  const [boardVariant, setBoardVariant] = useStateND('A');
  const [srcFilter, setSrcFilter] = useStateND('전체');
  const [missionCategory, setMissionCategory] = useStateND('전체');
  const [missionSearch, setMissionSearch] = useStateND('');
  const [missionSort, setMissionSort] = useStateND('due');

  const doc = DOCS.find(d => d.id === activeDoc) || DOCS[0];

  const candidatesByDoc = useMemoND(() => {
    const map = {};
    DOCS.forEach(d => {
      map[d.id] = d.blocks.filter(b => b.candidate && !extractedIds.has(b.id)).length;
    });
    return map;
  }, [extractedIds]);

  const extract = (block) => {
    if (extractedIds.has(block.id)) return;

    const m = {
      id: 'X-' + String(100 + missions.length + 1),
      title: block.text,
      lane: 'pool',
      assignee: null,
      source: 'doc',
      fromDoc: doc.title.split(' · ')[0],
      fromDocId: doc.id,
      blockId: block.id,
      suggestedAgents: block.suggestedAgents || ['spec'],
      eta: block.eta || '?d',
      due: block.due,
    };

    setMissions(prev => [m, ...prev]);
    setExtractedIds(prev => new Set([...prev, block.id]));
    setFlashId(m.id);
    setTimeout(() => setFlashId(null), 1000);
  };

  const extractAllInDoc = () => {
    const candidates = doc.blocks.filter(b => b.candidate && !extractedIds.has(b.id));
    if (candidates.length === 0) return;

    const newMissions = candidates.map((block, idx) => ({
      id: 'X-' + String(100 + missions.length + idx + 1),
      title: block.text,
      lane: 'pool',
      assignee: null,
      source: 'doc',
      fromDoc: doc.title.split(' · ')[0],
      fromDocId: doc.id,
      blockId: block.id,
      suggestedAgents: block.suggestedAgents || ['spec'],
      eta: block.eta || '?d',
      due: block.due,
    }));

    setMissions(prev => [...newMissions, ...prev]);
    setExtractedIds(prev => new Set([...prev, ...candidates.map(b => b.id)]));
  };

  const handleDrop = (lane, missionId) => {
    if (!missionId) return;

    setMissions(prev => prev.map(m => {
      if (m.id !== missionId) return m;

      const assignee =
        lane === 'mine'
          ? 'ys'
          : lane === 'pool'
            ? null
            : m.assignee;

      return { ...m, lane, assignee };
    }));

    setDragOverLane(null);
    setDraggedId(null);
    setFlashId(missionId);
    setTimeout(() => setFlashId(null), 800);
  };

  const pool = missions.filter(m => m.lane === 'pool');
  const mine = missions.filter(m => m.lane === 'mine');
  const others = missions.filter(m => m.lane === 'others');
  const getMissionCategory = (m) => MISSION_CATEGORY_BY_AGENT[(m.suggestedAgents || [])[0]] || '기타';
  const missionCategoryCounts = MISSION_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = missions.filter(m => getMissionCategory(m) === cat).length;
    return acc;
  }, {});
  const filteredMissions = missions
    .filter(m => {
      const matchCategory = missionCategory === '전체' || getMissionCategory(m) === missionCategory;
      const q = missionSearch.trim().toLowerCase();
      const matchSearch = !q
        || m.title.toLowerCase().includes(q)
        || (m.fromDoc || '').toLowerCase().includes(q);
      return matchCategory && matchSearch;
    })
    .sort((a, b) => {
      if (missionSort === 'title') return a.title.localeCompare(b.title);
      if (missionSort === 'lane') return a.lane.localeCompare(b.lane);
      return (a.due || '9999-12-31').localeCompare(b.due || '9999-12-31');
    });

  const renderCard = (m) => (
    <div key={m.id} style={flashId === m.id ? { animation: 'pulse-card 800ms ease-out' } : null}>
      <MissionDragCard
        m={m}
        dragging={draggedId === m.id}
        onDragStart={setDraggedId}
        onDragEnd={() => {
          setDraggedId(null);
          setDragOverLane(null);
        }}
        onCardClick={(m) => {
          setEditingMission(normalizeNotionMission(m, DOCS));
        }}
      />
    </div>
  );

  const renderMissionBoard = () => {
    const groups = [
      {
        id: 'pool',
        label: 'Mission Pool',
        subtitle: '공유 풀 · 누구나 가져갈 수 있어요',
        color: 'var(--primary)',
        missions: pool,
        empty: '우측 문서에서 미션 후보를 추출하세요',
        droppable: true,
      },
      {
        id: 'mine',
        label: '내 작업',
        subtitle: '유승현 · Designer',
        color: 'var(--success)',
        missions: mine,
        empty: '여기로 미션을 끌어다 놓으세요',
        droppable: true,
      },
      {
        id: 'others',
        label: '팀원 작업',
        subtitle: '담당자가 있는 팀 미션',
        color: 'var(--fg-subtle)',
        missions: others,
        empty: '아직 팀원 작업이 없어요',
        droppable: false,
      },
    ];

    return (
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16, alignItems: 'stretch'}}>
        {groups.map(group => {
          const isDropActive = dragOverLane === group.id;
          return (
            <div
              key={group.id}
              onDragOver={group.droppable ? (e) => { e.preventDefault(); setDragOverLane(group.id); } : undefined}
              onDragLeave={group.droppable ? () => setDragOverLane(prev => prev === group.id ? null : prev) : undefined}
              onDrop={group.droppable ? (e) => {
                e.preventDefault();
                handleDrop(group.id, e.dataTransfer.getData('text/mission-id'));
              } : undefined}
              style={{
                padding: '12px 12px 14px',
                borderRadius: 12,
                border: `1px solid ${isDropActive ? group.color : 'var(--border)'}`,
                background: isDropActive ? 'var(--primary-soft)' : 'var(--bg-elev-1)',
                minHeight: 220,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'border-color 120ms var(--ease), background 120ms var(--ease)',
              }}
            >
              <div className="h-stack between" style={{marginBottom: 10, gap: 10}}>
                <div className="h-stack gap-2" style={{minWidth: 0}}>
                  <span style={{width: 3, height: 14, borderRadius: 999, background: group.color, flexShrink: 0, alignSelf: 'center'}}/>
                  <div style={{minWidth: 0}}>
                    <div className="h-stack gap-2">
                      <span style={{fontSize: 11.5, fontWeight: 700, color: group.color, textTransform: 'uppercase', letterSpacing: '0.05em'}}>
                        {group.label}
                      </span>
                      <span style={{fontSize: 10.5, color: 'var(--fg-subtle)'}}>{group.missions.length}</span>
                    </div>
                    <div className="u-truncate" style={{fontSize: 11, color: 'var(--fg-subtle)', marginTop: 2}}>
                      {isDropActive && group.id === 'mine' ? '놓으면 내 작업으로 할당됩니다' : group.subtitle}
                    </div>
                  </div>
                </div>
                {group.id === 'others' && (
                  <div className="avatar-stack h-stack" style={{flexShrink: 0}}>
                    {TEAM.filter(p => p.id !== 'ys').slice(0, 4).map(p => (
                      <Avatar key={p.id} initials={p.initials} color={p.color} size={18}/>
                    ))}
                  </div>
                )}
              </div>

              {group.missions.length === 0 ? (
                <div style={{
                  padding: '18px 12px',
                  borderRadius: 10,
                  border: `1px dashed ${isDropActive ? group.color : 'var(--border)'}`,
                  background: 'var(--bg-subtle)',
                  color: 'var(--fg-subtle)',
                  textAlign: 'center',
                  fontSize: 12,
                }}>
                  {group.empty}
                </div>
              ) : (
                <div className="v-stack gap-2" style={{flex: 1}}>
                  {group.missions.map(renderCard)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderSourceBoard = () => {
    const sources = ['전체', ...DOCS.map(d => d.id), 'manual'];

    const sourceLabel = (id) =>
      id === '전체'
        ? '전체'
        : id === 'manual'
          ? '직접 작성'
          : (DOCS.find(d => d.id === id)?.title.split(' · ')[0] || id);

    const sourceCount = (id) =>
      id === '전체'
        ? missions.length
        : missions.filter(m => id === 'manual' ? !m.fromDocId : m.fromDocId === id).length;

    const srcMissions =
      srcFilter === '전체'
        ? missions
        : missions.filter(m => srcFilter === 'manual' ? !m.fromDocId : m.fromDocId === srcFilter);

    const LANE_LABEL = { pool: 'Pool', mine: '내 작업', others: '팀원' };
    const LANE_COLOR = { pool: 'var(--primary)', mine: 'var(--success)', others: 'var(--fg-subtle)' };

    return (
      <>
        <div style={{display: 'flex', gap: 4, flexWrap: 'wrap'}}>
          {sources.map(src => (
            <button
              key={src}
              onClick={() => {
                setSrcFilter(src);
                if (src !== '전체' && src !== 'manual') setActiveDoc(src);
              }}
              style={{
                height: 24,
                padding: '0 9px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: srcFilter === src ? 600 : 400,
                border: `1px solid ${srcFilter === src ? 'var(--primary)' : 'var(--border)'}`,
                background: srcFilter === src ? 'var(--primary-soft)' : 'transparent',
                color: srcFilter === src ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'all 120ms var(--ease)',
              }}
            >
              {sourceLabel(src)} <span style={{opacity: 0.6}}>{sourceCount(src)}</span>
            </button>
          ))}
        </div>

        <div style={{
          background: 'var(--bg-elev-1)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          overflow: 'hidden',
        }}>
          {srcMissions.length === 0 ? (
            <div style={{padding: 24, textAlign: 'center', fontSize: 12, color: 'var(--fg-subtle)'}}>
              해당 출처 미션이 없어요
            </div>
          ) : srcMissions.map((m, i) => {
            const owner = m.assignee ? TEAM.find(t => t.id === m.assignee) : null;
            const lc = LANE_COLOR[m.lane] || 'var(--fg-subtle)';

            return (
              <div
                key={m.id}
                onClick={() => setEditingMission(normalizeNotionMission(m, DOCS))}
                style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderBottom: i < srcMissions.length - 1 ? '1px solid var(--border)' : 'none',
                  borderLeft: `3px solid ${lc}`,
                  cursor: m.fromDocId ? 'pointer' : 'default',
                  transition: 'background 100ms',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-elev-2)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{flex: 1, minWidth: 0}}>
                  <div style={{fontSize: 12.5, fontWeight: 500, marginBottom: 3}} className="u-truncate">
                    {m.title}
                  </div>
                  <div className="h-stack gap-2">
                    <span style={{
                      fontSize: 10,
                      padding: '1px 5px',
                      borderRadius: 3,
                      background: lc + '22',
                      color: lc,
                      fontWeight: 600,
                    }}>
                      {LANE_LABEL[m.lane]}
                    </span>
                    {(m.suggestedAgents || []).map(a => <AgentAvatar key={a} kind={a} size={12}/>)}
                  </div>
                </div>

                <span className="mono" style={{fontSize: 10.5, color: 'var(--fg-subtle)', flexShrink: 0}}>
                  {m.eta}
                </span>

                {owner
                  ? <Avatar initials={owner.initials} color={owner.color} size={20}/>
                  : <span style={{fontSize: 10, color: 'var(--fg-subtle)', flexShrink: 0}}>미할당</span>}

                <button
                  className="icon-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingMission(normalizeNotionMission(m));
                  }}
                >
                  <Icon name="more" size={13}/>
                </button>
              </div>
            );
          })}
        </div>
      </>
    );
  };

  const renderCategoryBoard = () => {
    const groups = missionCategory === '전체'
      ? MISSION_CATEGORIES.filter(cat => filteredMissions.some(m => getMissionCategory(m) === cat))
      : [missionCategory];

    return (
      <>
        <div style={{ display: 'flex', gap: 2, marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 12, flexWrap: 'wrap' }}>
          {['전체', ...MISSION_CATEGORIES].map(cat => {
            const count = cat === '전체' ? missions.length : (missionCategoryCounts[cat] || 0);
            const isActive = missionCategory === cat;
            return (
              <button key={cat} onClick={() => setMissionCategory(cat)} style={{
                height: 28, padding: '0 12px', borderRadius: 999, border: 'none',
                background: isActive ? 'var(--primary-soft)' : 'transparent',
                color: isActive ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                fontSize: 12.5, fontWeight: isActive ? 600 : 400,
                cursor: 'pointer', fontFamily: 'inherit',
                transition: 'all 120ms var(--ease)',
              }}>
                {cat}
                <span style={{ marginLeft: 5, fontSize: 10.5, opacity: 0.7 }}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="h-stack between" style={{ marginBottom: 14, gap: 8 }}>
          <div className="h-stack gap-2" style={{
            height: 30, padding: '0 10px',
            background: 'var(--bg-inset)', border: '1px solid var(--border)', borderRadius: 8,
            flex: 1, maxWidth: 260,
          }}>
            <Icon name="search" size={12} color="var(--fg-subtle)"/>
            <input value={missionSearch} onChange={e => setMissionSearch(e.target.value)} placeholder="미션 검색..."
              style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: 12.5, color: 'var(--fg)', fontFamily: 'inherit', flex: 1, minWidth: 0 }}/>
          </div>
          <select value={missionSort} onChange={e => setMissionSort(e.target.value)} style={{
            height: 28, padding: '0 10px', borderRadius: 6, fontSize: 12,
            background: 'var(--bg-inset)', border: '1px solid var(--border)',
            color: 'var(--fg-muted)', fontFamily: 'inherit', cursor: 'pointer', outline: 'none',
          }}>
            <option value="due">마감순</option>
            <option value="title">제목순</option>
            <option value="lane">상태순</option>
          </select>
        </div>

        {filteredMissions.length === 0 && (
          <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--fg-subtle)', fontSize: 13 }}>
            {missionSearch ? '검색 결과가 없어요' : '미션이 없어요'}
          </div>
        )}

        {filteredMissions.length > 0 && groups.map(cat => {
          const catMissions = filteredMissions.filter(m => getMissionCategory(m) === cat);
          const cc = MISSION_CATEGORY_COLORS[cat] || 'var(--fg-subtle)';
          return (
            <div key={cat} style={{ marginBottom: 20 }}>
              <div className="h-stack gap-2" style={{ marginBottom: 10, padding: '0 2px' }}>
                <span style={{ width: 3, height: 14, borderRadius: 999, background: cc, flexShrink: 0, alignSelf: 'center' }}/>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: cc, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{cat}</span>
                <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>{catMissions.length}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 10 }}>
                {catMissions.map(m => {
                  const owner = m.assignee ? TEAM.find(t => t.id === m.assignee) : null;
                  const laneLabel = { pool: 'Pool', mine: '내 작업', others: '팀원' }[m.lane] || m.lane;
                  return (
                    <div key={m.id} onClick={() => setEditingMission(normalizeNotionMission(m, DOCS))} style={{
                      padding: '13px 14px', borderRadius: 10,
                      background: 'var(--bg-elev-2)',
                      border: '1px solid var(--border)', borderLeft: `3px solid ${cc}`,
                      cursor: 'pointer', transition: 'all 120ms var(--ease)',
                    }}
                      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.15)'; e.currentTarget.style.borderColor = cc; }}
                      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.borderLeftColor = cc; }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.4, marginBottom: 7 }} className="u-truncate">{m.title}</div>
                      <div className="h-stack gap-2" style={{ marginBottom: 8, flexWrap: 'wrap' }}>
                        <span style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,fontWeight:500,color:TONE_COL[m.lane === 'mine' ? 'success' : m.lane === 'pool' ? 'primary' : 'neutral']}}><span style={{width:6,height:6,borderRadius:'50%',background:TONE_COL[m.lane === 'mine' ? 'success' : m.lane === 'pool' ? 'primary' : 'neutral'],flexShrink:0}}/>{laneLabel}</span>
                        {(m.suggestedAgents || []).slice(0, 3).map(a => <AgentAvatar key={a} kind={a} size={14}/>)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)', lineHeight: 1.5, overflow: 'hidden', maxHeight: 38, marginBottom: 10 }}>
                        {m.fromDoc ? `${m.fromDoc}에서 추출된 미션` : '직접 작성된 미션'}
                      </div>
                      <div className="h-stack between">
                        {owner ? (
                          <div className="h-stack gap-1">
                            <Avatar initials={owner.initials} color={owner.color} size={16}/>
                            <span style={{ fontSize: 11, color: 'var(--fg-muted)' }}>{owner.name}</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>미할당</span>
                        )}
                        <span className="mono" style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>{m.due ? m.due.slice(5) : m.eta}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </>
    );
  };

  const renderDeadlineBoard = () => {
    const today = new Date('2026-05-28');

    const daysLeft = (due) => {
      if (!due) return null;
      return Math.ceil((new Date(due) - today) / (1000 * 60 * 60 * 24));
    };

    const BUCKETS = [
      { id: 'urgent', label: '긴급 · D-day 이하', color: 'var(--danger)', bg: 'rgba(226,102,102,0.08)', check: (d) => d !== null && d <= 1 },
      { id: 'week', label: '이번 주 · D-2~7', color: 'var(--warn)', bg: 'rgba(227,165,58,0.08)', check: (d) => d !== null && d >= 2 && d <= 7 },
      { id: 'later', label: '여유 · D-8 이상', color: 'var(--success)', bg: 'rgba(59,179,113,0.06)', check: (d) => d !== null && d > 7 },
      { id: 'none', label: '마감 미정', color: 'var(--fg-subtle)', bg: 'var(--bg-subtle)', check: (d) => d === null },
    ];

    return BUCKETS.map(bucket => {
      const bms = missions.filter(m => bucket.check(daysLeft(m.due)));
      if (bms.length === 0) return null;

      return (
        <div
          key={bucket.id}
          style={{
            borderRadius: 10,
            border: `1px solid ${bucket.color}44`,
            background: bucket.bg,
            overflow: 'hidden',
          }}
        >
          <div className="h-stack between" style={{padding: '9px 12px', borderBottom: `1px solid ${bucket.color}33`}}>
            <div className="h-stack gap-2">
              <span style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: bucket.color,
                display: 'block',
                alignSelf: 'center',
              }}/>
              <span style={{fontSize: 11.5, fontWeight: 700, color: bucket.color}}>
                {bucket.label}
              </span>
            </div>
            <span style={{fontSize: 11, color: bucket.color, fontFamily: 'var(--font-mono)', fontWeight: 600}}>
              {bms.length}
            </span>
          </div>

          <div className="v-stack gap-0">
            {bms.map((m, i) => {
              const owner = m.assignee ? TEAM.find(t => t.id === m.assignee) : null;
              const dl = daysLeft(m.due);

              return (
                <div
                  key={m.id}
                  onClick={() => setEditingMission(normalizeNotionMission(m, DOCS))}
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    padding: '9px 12px',
                    borderBottom: i < bms.length - 1 ? `1px solid ${bucket.color}22` : 'none',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = bucket.color + '10'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: 12.5, fontWeight: 500, marginBottom: 3}} className="u-truncate">
                      {m.title}
                    </div>
                    <div className="h-stack gap-1">
                      {(m.suggestedAgents || []).map(a => <AgentAvatar key={a} kind={a} size={11}/>)}
                      <span style={{fontSize: 10.5, color: 'var(--fg-subtle)', marginLeft: 2}}>
                        {m.fromDoc || '직접 작성'}
                      </span>
                    </div>
                  </div>

                  {m.due && (
                    <span className="mono" style={{fontSize: 11, fontWeight: 600, flexShrink: 0, color: bucket.color}}>
                      {dl !== null && dl <= 0 ? `D+${Math.abs(dl)}` : dl === 0 ? 'D-day' : `D-${dl}`}
                    </span>
                  )}

                  {owner
                    ? <Avatar initials={owner.initials} color={owner.color} size={20}/>
                    : <span style={{fontSize: 10, color: 'var(--fg-subtle)', flexShrink: 0, whiteSpace: 'nowrap'}}>미할당</span>}
                </div>
              );
            })}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="v-stack gap-5">
      <style>{`
        @keyframes pulse-card {
          0% { transform: scale(0.96); box-shadow: 0 0 0 4px var(--primary-soft); }
          60% { transform: scale(1.02); box-shadow: 0 0 0 6px var(--primary-soft); }
          100% { transform: scale(1); box-shadow: none; }
        }
      `}</style>

      <div className="h-stack between">
        <div>
          <h2 style={{fontSize: 22, fontWeight: 600, marginBottom: 4}}>대시보드</h2>
          <div style={{color: 'var(--fg-muted)', fontSize: 13.5}}>
            팀 노션 문서를 읽고 <span style={{color: 'var(--primary-soft-fg)', fontWeight: 500}}>Mission으로 추출</span>한 뒤,
            카드를 끌어다 내 작업에 할당하세요.
          </div>
        </div>
        <div className="h-stack gap-2">
          <Button variant="ghost" icon="branch">변경 이력</Button>
          <Button variant="secondary" icon="users">Notion에서 열기</Button>
          <Button icon="plus" onClick={onNewMission}>직접 작성</Button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
          gap: 18,
          alignItems: 'start',
        }}
      >
        <div className="card" style={{
          padding: 16,
          height: 500,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}>
          <div className="h-stack between" style={{alignItems: 'flex-start', gap: 16, marginBottom: 14}}>
            <div>
              <h3 style={{fontSize: 16, fontWeight: 700, marginBottom: 4}}>문서 대시보드</h3>
              <div style={{fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.55}}>
                A/B/C 보기에서 작업 흐름을 먼저 확인하고, 우측 문서에서 근거와 추가 후보를 추출합니다.
              </div>
            </div>
            <div className="h-stack gap-2" style={{flexShrink: 0}}>
              <span style={{fontSize:11,color:'var(--fg-subtle)'}}>{missions.length} missions · {pool.length} pool · {mine.length} mine</span>
            </div>
          </div>

          <div className="h-stack between" style={{paddingBottom: 2}}>
            <span style={{fontSize: 11, color: 'var(--fg-subtle)', fontWeight: 500}}>
              {{ A: '카테고리 · 미션 카드', B: '출처 · 문서별 필터', C: '마감 · 긴급도별 분류' }[boardVariant]}
            </span>

            <div className="h-stack gap-1">
              {[
                { id: 'A', label: '카테고리' },
                { id: 'B', label: '출처별' },
                { id: 'C', label: '마감별' },
              ].map(v => (
                <button
                  key={v.id}
                  onClick={() => setBoardVariant(v.id)}
                  style={{
                    height: 26,
                    padding: '0 10px',
                    borderRadius: 6,
                    fontSize: 11.5,
                    border: `1px solid ${boardVariant === v.id ? 'var(--primary)' : 'var(--border)'}`,
                    background: boardVariant === v.id ? 'var(--primary-soft)' : 'var(--bg)',
                    color: boardVariant === v.id ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontWeight: boardVariant === v.id ? 600 : 400,
                    transition: 'all 120ms var(--ease)',
                  }}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="v-stack gap-3" style={{marginTop: 16, flex: 1, minHeight: 0, overflow: 'auto', paddingRight: 4}}>
            {boardVariant === 'A' && renderCategoryBoard()}
            {boardVariant === 'B' && renderSourceBoard()}
            {boardVariant === 'C' && renderDeadlineBoard()}
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: 0,
            overflow: 'hidden',
            position: 'sticky',
            top: 0,
            height: 500,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{padding: '14px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elev-1)'}}>
            <div className="section-title" style={{marginBottom: 8}}>Active DOCS</div>
            <div className="h-stack gap-2" style={{flexWrap: 'wrap'}}>
              {DOCS.map(d => {
                const on = d.id === activeDoc;
                const remaining = candidatesByDoc[d.id];

                return (
                  <button
                    key={d.id}
                    onClick={() => setActiveDoc(d.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      height: 28,
                      padding: '0 9px',
                      borderRadius: 8,
                      border: `1px solid ${on ? 'var(--primary)' : 'var(--border)'}`,
                      background: on ? 'var(--primary-soft)' : 'var(--bg-inset)',
                      color: on ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                      fontSize: 11.5,
                      fontWeight: on ? 700 : 500,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{d.emoji}</span>
                    <span>{d.title.split(' · ')[0]}</span>
                    {remaining > 0 && (
                      <span className="mono" style={{fontSize: 10, opacity: 0.75}}>
                        {remaining}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-stack between" style={{padding: '12px 16px', borderBottom: '1px solid var(--border)', alignItems: 'flex-start', gap: 12}}>
            <div style={{minWidth: 0}}>
              <div style={{fontSize: 16, fontWeight: 700, marginBottom: 3}}>
                {doc.emoji} {doc.title}
              </div>
              <div style={{fontSize: 12, color: 'var(--fg-subtle)'}}>
                마지막 동기화 {doc.updated}
              </div>
            </div>
            <Button size="sm" variant="secondary" icon="sparkles" onClick={extractAllInDoc}>
              전부 추출
            </Button>
          </div>

          <div className="h-stack between" style={{padding: '9px 16px', background: 'var(--bg-elev-2)', borderBottom: '1px solid var(--border)'}}>
            <div className="h-stack gap-2" style={{fontSize: 12, color: 'var(--fg-muted)'}}>
              <Icon name="sparkles" size={13} color="var(--primary)"/>
              <span>
                <strong style={{color: 'var(--primary-soft-fg)'}}>
                  {candidatesByDoc[activeDoc]}개
                </strong> 미션 후보
              </span>
            </div>
            <span style={{fontSize: 11, color: 'var(--fg-subtle)'}}>
              블록에 hover하면 추출 가능
            </span>
          </div>

          <div
            className="col-scroll"
            style={{
              padding: '18px 24px 28px 32px',
              flex: 1,
              minHeight: 0,
              overflow: 'auto',
            }}
          >
            {doc.blocks.map(block => (
              <NotionBlock
                key={block.id}
                block={block}
                onExtract={extract}
                onHover={setHoverId}
                isHovered={hoverId === block.id}
                extractedIds={extractedIds}
              />
            ))}
          </div>
        </div>
      </div>

      {renderMissionBoard()}

      <div style={{display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16}}>
        <WorkloadPanel missions={missions}/>
        <DeadlinePanel missions={missions}/>
      </div>

      {editingMission && (
        <MissionDetailModal
          key={editingMission.id}
          mission={editingMission}
          onClose={() => setEditingMission(null)}
          onOpenWorkspace={onNewMission}
        />
      )}
    </div>
  );
};

window.DashboardNotion = DashboardNotion;
Object.assign(window, { MissionDetailModal, MissionReportModal, MISSION_STATUSES });
