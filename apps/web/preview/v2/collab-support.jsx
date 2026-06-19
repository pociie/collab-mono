/* global React, Icon, Button, Badge, Avatar, AgentAvatar, AGENTS, TONE_COL */
const { useState: useStateCollabSup } = React;

// =====================================================================
// Shared support components for the Collaborate view.
//
//   MissionDetailModal — opened when a task card in the AI-Bridge report
//   is clicked. Renders the `taskToMission(...)` shape produced inside
//   collaborate.jsx: { id, title, agents[], owner, due, initStatus,
//   teamName, srcDocTitle, srcDocEmoji, srcContext[], templateGoals[],
//   suggestedObjectives[] }.
// =====================================================================

const MISSION_STATUS_META = {
  deployed: { label: '완료',   tone: 'success' },
  progress: { label: '진행 중', tone: 'info' },
  paused:   { label: '블록됨', tone: 'danger' },
  discuss:  { label: '논의 필요', tone: 'warn' },
};

const CATEGORY_AGENT = {
  'Spec': 'spec', 'Design': 'design', 'Code': 'code',
  'QA': 'qa', 'Doc': 'doc', 'Report': 'report',
};

const CategoryChip = ({ category }) => {
  const kind = CATEGORY_AGENT[category];
  const color = kind && AGENTS[kind] ? AGENTS[kind].color : 'var(--fg-subtle)';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      height: 20, padding: '0 8px', borderRadius: 6,
      fontSize: 10.5, fontWeight: 600,
      color, background: `${kind && AGENTS[kind] ? color : 'var(--fg-subtle)'}1a`,
      border: `1px solid ${kind && AGENTS[kind] ? color : 'var(--border)'}33`,
      flexShrink: 0,
    }}>
      {kind && AGENTS[kind] && <AgentAvatar kind={kind} size={12}/>}
      {category}
    </span>
  );
};

const GoalRow = ({ item, suggested }) => (
  <div style={{
    border: `1px solid ${suggested ? 'var(--primary)' : 'var(--border)'}`,
    background: suggested ? 'var(--primary-soft)' : 'var(--bg-elev-2)',
    borderRadius: 10, padding: '12px 14px',
  }}>
    <div className="h-stack between" style={{gap: 10, marginBottom: 6, alignItems: 'flex-start'}}>
      <div style={{fontSize: 13.5, fontWeight: 600, lineHeight: 1.45, color: 'var(--fg)', flex: 1, minWidth: 0}}>
        {suggested && <Icon name="sparkles" size={12} color="var(--primary-soft-fg)" style={{marginRight: 6, verticalAlign: 'middle'}}/>}
        {item.goal}
      </div>
      {item.category && <CategoryChip category={item.category}/>}
    </div>
    {item.description && (
      <div style={{fontSize: 12, color: 'var(--fg-muted)', lineHeight: 1.7, whiteSpace: 'pre-line'}}>
        {item.description}
      </div>
    )}
  </div>
);

const TaskBridgeDetailModal = ({ mission, onClose, onOpenWorkspace }) => {
  const status = MISSION_STATUS_META[mission.initStatus] || MISSION_STATUS_META.discuss;
  const hasContext = (mission.srcContext || []).length > 0;

  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'var(--bg-overlay)',
        backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)', zIndex: 200,
        animation: 'fade-in 160ms var(--ease)',
      }}/>
      <div style={{
        position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 'min(680px, 94vw)', maxHeight: '90vh',
        background: 'var(--bg-elev-1)', border: '1px solid var(--border)',
        borderRadius: 14, boxShadow: 'var(--shadow-lg)',
        zIndex: 201, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* Header */}
        <div className="h-stack between" style={{
          padding: '14px 20px', borderBottom: '1px solid var(--border)',
          background: 'var(--bg-elev-2)', flexShrink: 0, gap: 12,
        }}>
          <div className="h-stack gap-2" style={{minWidth: 0}}>
            {mission.srcDocEmoji && <span style={{fontSize: 16}}>{mission.srcDocEmoji}</span>}
            <span className="u-truncate" style={{fontSize: 12.5, color: 'var(--fg-muted)'}}>
              {mission.srcDocTitle || mission.teamName || 'Mission'}
            </span>
          </div>
          <button onClick={onClose} className="icon-btn" style={{flexShrink: 0}}><Icon name="x" size={16}/></button>
        </div>

        {/* Body */}
        <div className="col-scroll" style={{flex: 1, overflow: 'auto', padding: '20px 24px'}}>
          {/* Title + meta */}
          <h2 style={{fontSize: 19, fontWeight: 700, lineHeight: 1.35, marginBottom: 10, letterSpacing: '-0.015em'}}>
            {mission.title}
          </h2>
          <div className="h-stack gap-2" style={{flexWrap: 'wrap', marginBottom: 20}}>
            {mission.id && <span className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{mission.id}</span>}
            <Badge tone={status.tone} dot>{status.label}</Badge>
            {mission.teamName && <span className="chip" style={{height: 22, padding: '0 9px', fontSize: 11}}>{mission.teamName}</span>}
            {mission.due && <span className="mono" style={{fontSize: 11, color: 'var(--fg-subtle)'}}>{mission.due}</span>}
            {(mission.agents || []).length > 0 && (
              <span className="h-stack gap-1" style={{marginLeft: 4}}>
                {mission.agents.map(a => AGENTS[a] ? <AgentAvatar key={a} kind={a} size={16}/> : null)}
              </span>
            )}
          </div>

          {/* Source context — decisions considered */}
          {hasContext && (
            <div style={{marginBottom: 22}}>
              <div className="section-title" style={{marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6}}>
                <Icon name="sparkles" size={12} color="var(--primary)"/>
                의사결정 시 고려한 컨텍스트
              </div>
              <div style={{
                border: '1px solid var(--border)', borderLeft: '3px solid var(--primary)',
                background: 'var(--bg-elev-2)', borderRadius: '0 10px 10px 0', padding: '14px 16px',
              }}>
                {mission.srcContext.map(block => (
                  <p key={block.id} style={{fontSize: 12.5, color: 'var(--fg)', lineHeight: 1.8, margin: '0 0 10px'}}>
                    {block.text}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Template goals */}
          {(mission.templateGoals || []).length > 0 && (
            <div style={{marginBottom: 22}}>
              <div className="section-title" style={{marginBottom: 10}}>미션 목표</div>
              <div className="v-stack gap-2">
                {mission.templateGoals.map((g, i) => <GoalRow key={i} item={g}/>)}
              </div>
            </div>
          )}

          {/* Suggested objectives */}
          {(mission.suggestedObjectives || []).length > 0 && (
            <div>
              <div className="section-title" style={{marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6}}>
                <Icon name="sparkles" size={12} color="var(--primary-soft-fg)"/>
                추천 세부 목표
              </div>
              <div className="v-stack gap-2">
                {mission.suggestedObjectives.map((g, i) => <GoalRow key={i} item={g} suggested/>)}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="h-stack between" style={{
          padding: '13px 20px', borderTop: '1px solid var(--border)',
          background: 'var(--bg-elev-2)', flexShrink: 0,
        }}>
          <span style={{fontSize: 11.5, color: 'var(--fg-muted)'}}>
            {(mission.templateGoals || []).length}개 목표 · 추천 {(mission.suggestedObjectives || []).length}개
          </span>
          <div className="h-stack gap-2">
            <Button variant="ghost" onClick={onClose}>닫기</Button>
            <Button icon="sparkles" onClick={() => onOpenWorkspace?.()}>내 작업으로 열기</Button>
          </div>
        </div>
      </div>
    </>
  );
};

Object.assign(window, { TaskBridgeDetailModal });
