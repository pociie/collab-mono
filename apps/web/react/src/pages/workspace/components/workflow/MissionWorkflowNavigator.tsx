import { useState } from 'react';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import { useMissionExecutionSummary } from '@/application/selectors/workspace-execution-selectors';
import styles from '@/pages/workspace/workspace.module.css';

// Static agent graph metadata (positions as % of SVG viewport)
const AGENT_META = {
  spec:   { label: 'Spec',   icon: '📄', color: '#6366f1', x: 14, y: 50, role: '요구사항과 에러 케이스를 정리해 구현과 QA 기준으로 넘깁니다.' },
  design: { label: 'Design', icon: '🎨', color: '#B5489E', x: 32, y: 24, role: '선택된 시안을 상태별 UI 요구사항으로 변환해 구현 흐름에 연결합니다.' },
  code:   { label: 'Code',   icon: '💻', color: '#10b981', x: 52, y: 50, role: '스파이크 구현과 API 계약 검증을 진행하고 리뷰 가능한 diff로 정리합니다.' },
  review: { label: 'Review', icon: '✓',  color: '#f59e0b', x: 74, y: 50, role: '구현 산출물을 검토하고 병합 전 리스크와 수정 포인트를 판정합니다.' },
  qa:     { label: 'QA',     icon: '⚡', color: '#3BB371', x: 86, y: 74, role: '에러 케이스와 결제 흐름을 테스트 시나리오로 확장합니다.' },
} as const;

type AgentId = keyof typeof AGENT_META;

// Static flow connections
const FLOWS: Array<{ from: AgentId; to: AgentId; label: string }> = [
  { from: 'spec',   to: 'code',   label: 'PRD 초안 → 구현' },
  { from: 'spec',   to: 'design', label: 'PRD 흐름 → 디자인' },
  { from: 'design', to: 'code',   label: '시안 → UI 요구사항' },
  { from: 'code',   to: 'review', label: 'diff → 리뷰' },
  { from: 'spec',   to: 'qa',     label: '에러 케이스 → QA' },
];

// Map goal index to agent key for status coloring
const AGENT_ORDER: AgentId[] = ['spec', 'design', 'code', 'review', 'qa'];

const GOAL_STATUS_LABEL: Record<string, string> = {
  planned:          '대기',
  executing:        '진행',
  decision_pending: '조정',
  fulfilled:        '완료',
  rejected:         '반려',
};

export function MissionWorkflowNavigator() {
  const selectedGoalId = useWorkspaceSessionStore(s => s.selectedGoalId);
  const selectGoal     = useWorkspaceSessionStore(s => s.selectGoal);
  const { goals, totalPendingAdjustments, isLoading } = useMissionExecutionSummary();

  const [selectedAgentId, setSelectedAgentId] = useState<AgentId>('spec');

  const sortedGoals = [...goals].sort((a, b) => a.order - b.order);
  const adjustCount = totalPendingAdjustments;
  const avgProgress = sortedGoals.length
    ? Math.round(sortedGoals.filter(g => g.status === 'fulfilled').length / sortedGoals.length * 100)
    : 0;

  // Determine active goal for context
  const activeGoal = selectedGoalId
    ? sortedGoals.find(g => g.id === selectedGoalId)
    : sortedGoals.find(g => g.status === 'executing') ?? sortedGoals[0];

  // Divide goals into 3 lanes
  const discovery  = sortedGoals.slice(0, 1);
  const parallel   = sortedGoals.slice(1, Math.max(sortedGoals.length - 1, 1));
  const validation = sortedGoals.slice(Math.max(sortedGoals.length - 1, 1));

  // Agent state derived from goal statuses
  const agentStateFor = (agentId: AgentId): { label: string; color: string } => {
    const idx = AGENT_ORDER.indexOf(agentId);
    const goal = sortedGoals[idx];
    if (!goal) return { label: '유휴', color: 'var(--fg-subtle)' };
    switch (goal.status) {
      case 'executing':        return { label: '작업 중', color: 'var(--primary)' };
      case 'decision_pending': return { label: '조정',    color: 'var(--warn)' };
      case 'fulfilled':        return { label: '완료',    color: 'var(--success)' };
      default:                 return { label: '대기',    color: 'var(--fg-subtle)' };
    }
  };

  const workflowGraphHeight = 148;

  if (isLoading && !sortedGoals.length) {
    return (
      <div className={styles.workflowStrip}>
        <div className={styles.workflowItems}>
          <div className={styles.workflowItem}>불러오는 중…</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.workflowStrip} ${styles.workflowVizPanel}`} style={{ minHeight: 'unset', height: 'auto' }}>
      {/* Header */}
      <div className={styles.workflowVizHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
          <span style={{ fontSize: 13, fontWeight: 800 }}>AI 미션 워크플로우</span>
          {activeGoal && (
            <span className={styles.workflowVizMetaTag} style={{ color: 'var(--info)' }}>
              {activeGoal.title}
            </span>
          )}
          <span className={styles.workflowVizMetaTag} style={{ color: adjustCount ? 'var(--warn)' : 'var(--success)' }}>
            {adjustCount ? `${adjustCount}개 조정 필요` : '안정'}
          </span>
          <span className={styles.workflowVizMetaTag} style={{ color: 'var(--primary)' }}>
            {avgProgress}% 완료
          </span>
        </div>
      </div>

      {/* Parallel lanes */}
      <div className={styles.laneGrid}>
        {[
          { id: 'discovery', label: '선행 레인', desc: '컨텍스트 확정', goals: discovery },
          { id: 'parallel',  label: '병렬 레인', desc: 'Spec · Design · Code 동시 진행', goals: parallel },
          { id: 'validation',label: '검증 레인', desc: 'QA / Review 수렴', goals: validation },
        ].map(lane => {
          const hasRunning = lane.goals.some(g => g.status === 'executing');
          const laneActive = lane.goals.some(g => activeGoal && g.id === activeGoal.id);
          return (
            <div
              key={lane.id}
              className={`${styles.laneCard} ${laneActive ? styles.laneCardActive : ''}`}
            >
              <div className={styles.laneCardHeader}>
                <span
                  className={styles.laneCardLabel}
                  style={{ color: laneActive ? 'var(--primary-soft-fg)' : 'var(--fg-muted)' }}
                >
                  {lane.label}
                </span>
                {hasRunning && <span className={styles.lanePulseDot} />}
              </div>
              <div className={styles.laneCardDesc}>{lane.desc}</div>
              <div className={styles.laneGoalRow}>
                {lane.goals.length === 0 ? (
                  <span className={styles.laneGoalBtn} style={{ cursor: 'default', opacity: 0.4 }}>—</span>
                ) : (
                  lane.goals.map(goal => {
                    const isSelected = goal.id === (selectedGoalId ?? activeGoal?.id);
                    const isRunning  = goal.status === 'executing';
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => selectGoal(goal.id)}
                        className={[
                          styles.laneGoalBtn,
                          isSelected ? styles.laneGoalBtnSelected : '',
                          !isSelected && isRunning ? styles.laneGoalBtnRunning : '',
                        ].filter(Boolean).join(' ')}
                      >
                        {goal.title}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Agent flow graph */}
      <div
        className={styles.agentGraphContainer}
        style={{ height: workflowGraphHeight }}
      >
        {/* SVG connection lines */}
        <svg
          className={styles.agentGraphSvg}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <marker id="wf-arrow-primary" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--primary)" />
            </marker>
            <marker id="wf-arrow-subtle" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--fg-subtle)" />
            </marker>
          </defs>
          {FLOWS.map((flow, i) => {
            const from = AGENT_META[flow.from];
            const to   = AGENT_META[flow.to];
            const activeFrom = agentStateFor(flow.from).color !== 'var(--fg-subtle)';
            const curve = Math.abs(from.y - to.y) * 0.3 + 9;
            const path = `M ${from.x} ${from.y} C ${from.x + curve} ${from.y}, ${to.x - curve} ${to.y}, ${to.x} ${to.y}`;
            return (
              <path
                key={i}
                d={path}
                fill="none"
                stroke={activeFrom ? 'var(--primary)' : 'var(--fg-subtle)'}
                strokeWidth={activeFrom ? 0.7 : 0.45}
                strokeDasharray={activeFrom ? '4 3' : 'none'}
                opacity={activeFrom ? 0.85 : 0.3}
                markerEnd={activeFrom ? 'url(#wf-arrow-primary)' : 'url(#wf-arrow-subtle)'}
                style={{ animation: activeFrom ? 'workflowFlow 900ms linear infinite' : 'none' }}
              />
            );
          })}
        </svg>

        {/* Flow labels */}
        {FLOWS.map((flow, i) => {
          const from = AGENT_META[flow.from];
          const to   = AGENT_META[flow.to];
          const midX = (from.x + to.x) / 2;
          const midY = (from.y + to.y) / 2 - 8;
          const activeFrom = agentStateFor(flow.from).color !== 'var(--fg-subtle)';
          return (
            <button
              key={i}
              type="button"
              className={styles.flowLabel}
              style={{
                left: `${midX}%`,
                top: `${midY}%`,
                color: activeFrom ? 'var(--primary-soft-fg)' : 'var(--fg-muted)',
                borderColor: activeFrom ? 'var(--primary)' : 'var(--border)',
                background: activeFrom ? 'var(--primary)' : 'var(--bg-elev-2)',
                opacity: activeFrom ? 1 : 0.55,
              }}
            >
              {flow.label}
            </button>
          );
        })}

        {/* Agent nodes */}
        {(Object.entries(AGENT_META) as [AgentId, typeof AGENT_META[AgentId]][]).map(([id, agent]) => {
          const state       = agentStateFor(id);
          const isSelected  = selectedAgentId === id;
          const isActive    = state.color === 'var(--primary)';
          const isWarn      = state.color === 'var(--warn)';
          const taskGoalIdx = AGENT_ORDER.indexOf(id);
          const taskGoal    = sortedGoals[taskGoalIdx];

          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSelectedAgentId(id);
                if (taskGoal) selectGoal(taskGoal.id);
              }}
              className={[
                styles.agentNode,
                isActive && !isWarn ? styles.agentNodeActive : '',
                isWarn ? styles.agentNodeWarn : '',
              ].filter(Boolean).join(' ')}
              style={{
                left: `${agent.x}%`,
                top: `${agent.y}%`,
                border: `1.5px solid ${isSelected ? agent.color : state.color === 'var(--fg-subtle)' ? 'var(--border)' : state.color}`,
                background: isSelected ? `${agent.color}16` : 'var(--bg-elev-1)',
                boxShadow: isSelected ? 'var(--shadow-sm)' : 'none',
                opacity: taskGoal || isSelected ? 1 : 0.55,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <span
                  className={styles.agentIconBox}
                  style={{ background: `${agent.color}22`, color: agent.color }}
                >
                  {agent.icon}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className={styles.agentNodeLabel}>{agent.label}</div>
                  <div className={styles.agentNodeStatus} style={{ color: state.color }}>
                    <span
                      className={styles.agentStatusDot}
                      style={{
                        background: state.color,
                        animation: isActive || isWarn ? 'pulseDot 1s ease-in-out infinite' : 'none',
                      }}
                    />
                    {state.label}
                    {taskGoal && (
                      <span style={{ color: 'var(--fg-subtle)', marginLeft: 2 }}>
                        · {GOAL_STATUS_LABEL[taskGoal.status]}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
