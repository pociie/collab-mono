import { useMemo, useState } from 'react';
import {
  useMissionExecutionSummary,
  type ExecutionGoalSummary,
} from '@/application/selectors/workspace-execution-selectors';
import { usePresetStore } from '@/pages/preset/store/preset-store';
import { useChatRuntimeStore } from '@/lib/chat-client/chat-runtime-store';
import styles from '@/pages/workspace/workspace.module.css';

type CoordTemplate = 'direction' | 'code' | 'design';

interface RosterEntry {
  kind:          string;
  label:         string;
  color:         string;
  icon:          string;
  coordTemplate: CoordTemplate;
}

const FALLBACK_AGENT_ROSTER: RosterEntry[] = [
  { kind: 'spec',   label: 'Spec',   color: '#6366f1', icon: '📄', coordTemplate: 'direction' },
  { kind: 'design', label: 'Design', color: '#B5489E', icon: '🎨', coordTemplate: 'design'    },
  { kind: 'code',   label: 'Code',   color: '#10b981', icon: '💻', coordTemplate: 'code'      },
  { kind: 'review', label: 'Review', color: '#f59e0b', icon: '✓',  coordTemplate: 'code'      },
  { kind: 'qa',     label: 'QA',     color: '#3BB371', icon: '⚡', coordTemplate: 'direction' },
];

function scopeToCoordTemplate(scope: string[]): CoordTemplate {
  if (scope.some(s => s === 'front' || s === 'back')) return 'code';
  if (scope.includes('design'))                        return 'design';
  return 'direction';
}

function useAgentRoster(): RosterEntry[] {
  const teamAgents    = usePresetStore(s => s.teamAgents);
  const settingsLoaded = usePresetStore(s => s.settingsLoaded);

  if (!settingsLoaded || teamAgents.length === 0) return FALLBACK_AGENT_ROSTER;

  return teamAgents.filter(a => a.enabled).map(a => ({
    kind:          a.id,
    label:         a.name,
    color:         a.color,
    icon:          '🤖',
    coordTemplate: scopeToCoordTemplate(a.scope),
  }));
}

const GOAL_TO_STATUS: Record<string, 'busy' | 'wait' | 'done' | 'idle'> = {
  executing:        'busy',
  decision_pending: 'wait',
  fulfilled:        'done',
  planned:          'idle',
  rejected:         'idle',
};

const AGENT_STATUS_LABEL: Record<string, string> = {
  busy: '작업 진행 중',
  wait: '조정 요청 중',
  done: '완료',
  idle: '대기 중',
};

// ── Complexity dots ────────────────────────────────────────────────────────────

function ComplexityDots({ n, color }: { n: number; color: string }) {
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {[0, 1, 2, 3].map(i => (
        <span
          key={i}
          style={{
            width: 5, height: 5, borderRadius: '50%', display: 'inline-block',
            background: i < n ? color : 'var(--border)',
          }}
        />
      ))}
    </div>
  );
}

// ── Code template (radio options + collapsible code) ──────────────────────────

const DEFAULT_CODE_OPTIONS = [
  {
    label: 'A 옵션',
    desc: '기본 방식으로 구현합니다. 빠른 구현이 가능하나 확장성이 낮습니다.',
    tags: ['빠른 구현'],
    complexity: 2,
    code: '// 방식 A — 기본 구현\nexport async function handleAction(req) {\n  return await basicHandler(req);\n}',
  },
  {
    label: 'B 옵션',
    desc: '확장성을 고려한 구조화된 방식으로 구현합니다.',
    tags: ['권장'],
    complexity: 3,
    code: '// 방식 B — 확장 가능 구현\nexport async function handleAction(req) {\n  const validated = await validate(req);\n  return await structuredHandler(validated);\n}',
  },
];

function CodeTemplate({ color }: { color: string }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {DEFAULT_CODE_OPTIONS.map((opt, i) => (
        <div
          key={i}
          style={{
            border: `2px solid ${selected === i ? color : 'var(--border)'}`,
            borderRadius: 10,
            background: selected === i ? `${color}0a` : 'var(--bg-inset, var(--bg-elev-1))',
            overflow: 'hidden',
            transition: 'border-color 120ms',
          }}
        >
          {/* Option row */}
          <div
            style={{ padding: '10px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}
            onClick={() => setSelected(i)}
          >
            <div style={{
              width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
              border: `2px solid ${selected === i ? color : 'var(--border)'}`,
              background: selected === i ? color : 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 120ms',
            }}>
              {selected === i && <div style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--bg)' }} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: selected === i ? color : 'var(--fg)' }}>
                {opt.label}
              </div>
              <div style={{ fontSize: 11, color: 'var(--fg-muted)', marginTop: 2 }}>{opt.desc}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
              <div style={{ display: 'flex', gap: 3 }}>
                {opt.tags.map(t => (
                  <span key={t} style={{
                    fontSize: 10, padding: '1px 5px', borderRadius: 4,
                    background: `${color}22`, color, fontWeight: 600,
                  }}>{t}</span>
                ))}
              </div>
              <ComplexityDots n={opt.complexity} color={color} />
            </div>
          </div>

          {/* Code toggle */}
          <div style={{ borderTop: '1px solid var(--border)' }}>
            <button
              type="button"
              onClick={() => setExpanded(expanded === i ? null : i)}
              style={{
                all: 'unset', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', width: '100%', boxSizing: 'border-box',
                fontSize: 11, color: 'var(--fg-subtle)',
              }}
            >
              <span>코드 예시</span>
              <span style={{ marginLeft: 'auto' }}>{expanded === i ? '▲' : '▼'}</span>
            </button>
            {expanded === i && (
              <pre style={{
                margin: '0 10px 10px', padding: '8px 10px',
                background: 'var(--bg-inset, #111)',
                borderRadius: 6, fontSize: 11, lineHeight: 1.6,
                color: 'var(--fg-muted)', overflowX: 'auto',
                fontFamily: 'monospace', whiteSpace: 'pre',
              }}>
                <code>{opt.code}</code>
              </pre>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Direction template (Q&A textareas) ────────────────────────────────────────

const DEFAULT_DIRECTION_QUESTIONS = [
  { id: 'q1', label: '진행 방향', placeholder: '어떤 방향으로 진행하면 좋을지 알려주세요' },
  { id: 'q2', label: '우선 처리 사항', placeholder: '먼저 처리해야 할 사항이 있다면 입력해 주세요' },
];

function DirectionTemplate() {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {DEFAULT_DIRECTION_QUESTIONS.map(q => (
        <div key={q.id}>
          <label style={{
            display: 'block', fontSize: 12, fontWeight: 500,
            marginBottom: 4, color: 'var(--fg-muted)',
          }}>
            {q.label}
          </label>
          <textarea
            value={answers[q.id] || ''}
            onChange={e => setAnswers(a => ({ ...a, [q.id]: e.target.value }))}
            placeholder={q.placeholder}
            rows={2}
            style={{
              width: '100%', boxSizing: 'border-box',
              background: 'var(--bg-inset, var(--bg))',
              border: '1px solid var(--border)',
              borderRadius: 7, padding: '7px 9px',
              fontSize: 12, color: 'var(--fg)',
              resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5,
              outline: 'none', transition: 'border-color 120ms',
            }}
            onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
            onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
          />
        </div>
      ))}
    </div>
  );
}

function AgentRuntimeOverview() {
  const subAgentRuns = useChatRuntimeStore(s => s.subAgentRuns);
  const orchestratorRuns = useChatRuntimeStore(s => s.orchestratorRuns);
  const approvalRequests = useChatRuntimeStore(s => s.approvalRequests);
  const resolveApproval = useChatRuntimeStore(s => s.resolveApproval);
  const cancelRun = useChatRuntimeStore(s => s.cancelRun);

  const activeSubAgents = useMemo(() => (
    Object.values(subAgentRuns)
      .filter(run => run.status === 'running' || run.status === 'queued')
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 4)
  ), [subAgentRuns]);
  const activeOrchestrators = useMemo(() => (
    Object.values(orchestratorRuns)
      .filter(run => run.status === 'running' || run.status === 'queued')
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 3)
  ), [orchestratorRuns]);
  const pendingApprovals = useMemo(() => (
    Object.values(approvalRequests)
      .filter(approval => approval.status === 'pending')
      .sort((a, b) => b.requestedAt - a.requestedAt)
      .slice(0, 3)
  ), [approvalRequests]);

  if (activeSubAgents.length === 0 && activeOrchestrators.length === 0 && pendingApprovals.length === 0) {
    return null;
  }

  return (
    <div className={styles.agentDetailTaskCard}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg)' }}>
          Chat Orchestrator 작업
        </span>
        {activeOrchestrators.length > 0 && (
          <span style={{ marginLeft: 'auto', fontSize: 10.5, color: 'var(--fg-muted)' }}>
            {activeOrchestrators.length}개 실행 중
          </span>
        )}
      </div>

      {pendingApprovals.map(approval => (
        <div key={approval.id} className={styles.approvalCard} style={{ marginBottom: 6 }}>
          <div className={styles.approvalCardMain}>
            <span className={styles.approvalCardTitle}>{approval.title}</span>
            <span className={styles.approvalCardSummary}>
              {approval.summary}
              {approval.files?.length ? ` · ${approval.files.length}개 파일` : ''}
            </span>
          </div>
          <div className={styles.approvalCardActions}>
            <button
              type="button"
              className={styles.approvalRejectBtn}
              onClick={() => resolveApproval?.(approval.id, false)}
              disabled={!resolveApproval}
            >
              거부
            </button>
            <button
              type="button"
              className={styles.approvalApproveBtn}
              onClick={() => resolveApproval?.(approval.id, true)}
              disabled={!resolveApproval}
            >
              승인
            </button>
          </div>
        </div>
      ))}

      {activeSubAgents.map(run => (
        <div key={run.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: '1px solid var(--border)' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 650, color: 'var(--fg)' }}>{run.label}</div>
            <div style={{ fontSize: 10.5, color: 'var(--fg-subtle)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {run.purpose}
            </div>
          </div>
          <button
            type="button"
            className={styles.activePlanTagAction}
            onClick={() => cancelRun?.(run.id)}
            disabled={!cancelRun}
          >
            중단
          </button>
        </div>
      ))}
    </div>
  );
}

// ── Agent detail view (right pane) ────────────────────────────────────────────

function AgentDetailView({
  goal,
  agentIndex,
  roster,
}: {
  goal: ExecutionGoalSummary | undefined;
  agentIndex: number;
  roster: RosterEntry[];
}) {
  const agent      = roster[Math.min(agentIndex, roster.length - 1)];
  const agentSt    = goal ? (GOAL_TO_STATUS[goal.status] ?? 'idle') : 'idle';
  const stColor    =
    agentSt === 'busy' ? agent.color    :
    agentSt === 'wait' ? 'var(--warn)'  :
    agentSt === 'done' ? 'var(--success)' :
    'var(--fg-subtle)';
  const isCoord    = goal?.status === 'decision_pending';
  const progressPct =
    agentSt === 'done' ? 100 :
    agentSt === 'busy' ? 60  :
    agentSt === 'wait' ? 75  : 0;

  return (
    <div className={styles.agentDetailPane}>
      {/* Agent header */}
      <div className={styles.agentDetailHeader}>
        <div style={{
          width: 40, height: 40, borderRadius: 12, flexShrink: 0,
          background: agent.color + '18', border: `1.5px solid ${agent.color}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20,
        }}>
          {agent.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fg)' }}>
            {agent.label} Agent
          </div>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 3,
            padding: '2px 8px', borderRadius: 999,
            background: stColor + '18', color: stColor,
            fontSize: 11, fontWeight: 600,
          }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: stColor }} />
            {AGENT_STATUS_LABEL[agentSt]}
          </span>
        </div>
      </div>

      <AgentRuntimeOverview />

      {/* Task summary card */}
      {goal && (
        <div className={styles.agentDetailTaskCard}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg)', marginBottom: 6 }}>
            {goal.title}
          </div>
          <div className={styles.agentDetailProgressBar}>
            <div style={{
              height: '100%',
              width: `${progressPct}%`,
              background: agentSt === 'done' ? 'var(--success)' : agent.color,
              borderRadius: 999, transition: 'width 400ms',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
            <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)' }}>
              산출물 {goal.outputCount}개
            </span>
            <span style={{ fontSize: 10.5, color: stColor, fontWeight: 600 }}>
              {progressPct}%
            </span>
          </div>
        </div>
      )}

      {/* Coordination panel — shown when decision_pending */}
      {isCoord && (
        <div className={styles.agentCoordSection}>
          <div className={styles.agentCoordAlert}>
            <span>⚠</span>
            <span>조정 요청 — 선택 후 진행해 주세요</span>
          </div>
          <div className={styles.agentCoordBody}>
            {agent.coordTemplate === 'code'
              ? <CodeTemplate color={agent.color} />
              : <DirectionTemplate />
            }
          </div>
          <div className={styles.agentCoordFooter}>
            <button
              type="button"
              className={styles.coordConfirmBtn}
              style={{ background: agent.color }}
            >
              ✓ 선택 확정하고 계속
            </button>
            <button type="button" className={styles.coordDetailBtn}>
              상세 비교 요청
            </button>
          </div>
        </div>
      )}

      {/* Busy state — in-progress note */}
      {!isCoord && goal && agentSt === 'busy' && (
        <div className={styles.agentInProgressNote}>
          <span>⟳</span>
          <span>에이전트가 작업 중입니다…</span>
        </div>
      )}

      {/* No goal assigned */}
      {!goal && (
        <div className={styles.agentInProgressNote}>
          <span style={{ color: 'var(--fg-subtle)', fontSize: 12 }}>
            이 에이전트에 할당된 작업이 없습니다.
          </span>
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function ActiveAgentPanel() {
  const { goals } = useMissionExecutionSummary();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const AGENT_ROSTER = useAgentRoster();

  const sortedGoals = [...goals].sort((a, b) => a.order - b.order);

  function agentStatus(idx: number): 'busy' | 'wait' | 'done' | 'idle' {
    const g = sortedGoals[idx];
    if (!g) return 'idle';
    return GOAL_TO_STATUS[g.status] ?? 'idle';
  }

  const pendingCount = AGENT_ROSTER.filter((_, i) => agentStatus(i) === 'wait').length;

  return (
    <div className={styles.subagentMonitor}>
      {/* ── Left pane: agent list ── */}
      <div className={styles.agentListPane}>
        <div className={styles.agentListHeader}>
          <span className={styles.agentListHeaderTitle}>Active Agents</span>
        </div>

        <div className={styles.agentListBody}>
          {AGENT_ROSTER.map((agent, idx) => {
            const st        = agentStatus(idx);
            const goal      = sortedGoals[idx];
            const dotColor  =
              st === 'busy' ? agent.color  :
              st === 'wait' ? 'var(--warn)' :
              st === 'done' ? 'var(--success)' :
              'var(--border-strong)';
            const isSelected = selectedIdx === idx;
            const isPulse    = st === 'busy' || st === 'wait';

            return (
              <button
                key={agent.kind}
                type="button"
                className={`${styles.agentListItem} ${isSelected ? styles.agentListItemSelected : ''}`}
                onClick={() => setSelectedIdx(idx)}
              >
                {/* Avatar */}
                <div style={{ position: 'relative', width: 32, height: 32, flexShrink: 0 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 9,
                    background: agent.color + (st === 'idle' ? '10' : '20'),
                    border: `1.5px solid ${st === 'idle' ? 'var(--border)' : agent.color}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 15,
                    boxShadow: isPulse ? `0 0 0 3px ${agent.color}18` : 'none',
                  }}>
                    {agent.icon}
                  </div>
                  <span style={{
                    position: 'absolute', bottom: -1, right: -1,
                    width: 8, height: 8, borderRadius: '50%',
                    background: dotColor, border: '2px solid var(--bg-elev-1)',
                  }} />
                </div>

                {/* Label + sub-label */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 12.5, fontWeight: 600,
                    color: st === 'idle' ? 'var(--fg-muted)' : 'var(--fg)',
                  }}>
                    {agent.label}
                  </div>
                  {goal && (
                    <div style={{
                      fontSize: 10.5, color: 'var(--fg-subtle)', marginTop: 1,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {st === 'busy' ? goal.title : st === 'wait' ? '입력 필요' : st === 'done' ? '완료' : '대기 중'}
                    </div>
                  )}
                </div>

                {/* "입력 필요" badge */}
                {st === 'wait' && (
                  <span style={{
                    padding: '2px 6px', borderRadius: 999, fontSize: 10, fontWeight: 700,
                    background: 'var(--warn-soft)', color: 'var(--warn)', flexShrink: 0,
                  }}>
                    입력 필요
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer: batch response button when pending */}
        {pendingCount > 0 && (
          <div className={styles.agentListFooter}>
            <span style={{ fontSize: 11, color: 'var(--warn)' }}>
              {pendingCount}개 에이전트 조정 필요
            </span>
            <button type="button" className={styles.agentListBatchBtn}>
              일괄 응답
            </button>
          </div>
        )}
      </div>

      {/* ── Right pane: agent detail ── */}
      <AgentDetailView goal={sortedGoals[selectedIdx]} agentIndex={selectedIdx} roster={AGENT_ROSTER} />
    </div>
  );
}
