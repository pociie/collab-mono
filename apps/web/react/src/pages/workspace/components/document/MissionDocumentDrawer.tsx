'use client';

import React, { useState, useMemo } from 'react';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import {
  connectWorkspaceRoot,
  useLocalFsStore,
} from '@/pages/workspace/components/chat/local-fs-store';
import type { WorkspaceGoalSnapshotDto } from '@collab/app-board';
import styles from '@/pages/workspace/workspace.module.css';

// ── Constants ─────────────────────────────────────────────────────────────────

const AGENT_ORDER = ['spec', 'design', 'code', 'review', 'qa'] as const;
type AgentKind = (typeof AGENT_ORDER)[number];

const AGENT_META: Record<AgentKind, { name: string; color: string; icon: string }> = {
  spec: { name: 'Spec Agent', color: '#6366f1', icon: '📄' },
  design: { name: 'Design Agent', color: '#B5489E', icon: '🎨' },
  code: { name: 'Code Agent', color: '#10b981', icon: '💻' },
  review: { name: 'Review Agent', color: '#f59e0b', icon: '✓' },
  qa: { name: 'QA Agent', color: '#3BB371', icon: '⚡' },
};

const GOAL_STATUS_COLOR: Record<string, string> = {
  planned: 'var(--fg-subtle)',
  executing: 'var(--primary)',
  decision_pending: 'var(--warn)',
  fulfilled: 'var(--success)',
  rejected: 'var(--danger)',
};

const MISSION_STATUS_LABEL: Record<string, string> = {
  deployed: '배포됨',
  active: '진행 중',
  pending: '대기',
};

const MISSION_STATUS_COLOR: Record<string, string> = {
  deployed: 'var(--success)',
  active: 'var(--info)',
  pending: 'var(--fg-subtle)',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map(w => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function agentForGoal(idx: number): AgentKind {
  return AGENT_ORDER[Math.min(idx, AGENT_ORDER.length - 1)] ?? 'spec';
}

// ── Adjustment card rendering ─────────────────────────────────────────────────

interface AdjCardProps {
  goal: WorkspaceGoalSnapshotDto;
  agentKind: AgentKind;
  adjSel: Record<string, string>;
  setAdjSel: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  adjActions: Record<string, string>;
  setAdjActions: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  comments: Record<string, { text: string; time: string }[]>;
  setComments: React.Dispatch<
    React.SetStateAction<Record<string, { text: string; time: string }[]>>
  >;
  commentInputs: Record<string, string>;
  setCommentInputs: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

function AdjCard({
  goal,
  agentKind,
  adjSel,
  setAdjSel,
  adjActions,
  setAdjActions,
  comments,
  setComments,
  commentInputs,
  setCommentInputs,
}: AdjCardProps) {
  const agent = AGENT_META[agentKind];
  const adjId = goal.id;
  const isResolved = !!adjActions[adjId];
  const selected = adjSel[adjId];
  const adjComments = comments[adjId] ?? [];

  function addComment() {
    const text = (commentInputs[adjId] ?? '').trim();
    if (!text) return;
    const time = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    setComments(prev => ({ ...prev, [adjId]: [...(prev[adjId] ?? []), { text, time }] }));
    setCommentInputs(prev => ({ ...prev, [adjId]: '' }));
  }

  return (
    <div
      style={{
        background: 'var(--bg-elev-2)',
        borderRadius: 10,
        border: '1px solid var(--border)',
        overflow: 'hidden',
        opacity: isResolved ? 0.78 : 1,
        marginBottom: 10,
      }}
    >
      {/* Card header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '9px 12px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-subtle)',
        }}
      >
        <span
          style={{
            width: 18,
            height: 18,
            borderRadius: 6,
            background: agent.color + '22',
            color: agent.color,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11,
            flexShrink: 0,
          }}
        >
          {agent.icon}
        </span>
        <span style={{ fontSize: 12, fontWeight: 600, flex: 1, color: 'var(--fg)' }}>
          {agent.name} · 조정 요청
        </span>
        <span
          style={{
            fontSize: 10,
            padding: '2px 7px',
            borderRadius: 999,
            fontWeight: 600,
            background: isResolved ? 'rgba(59,179,113,0.15)' : 'rgba(227,165,58,0.15)',
            color: isResolved ? 'var(--success)' : 'var(--warn)',
          }}
        >
          {isResolved ? '처리됨' : '검토 요청'}
        </span>
      </div>

      {/* Body — code-select style for decision_pending */}
      {goal.status === 'decision_pending' && (
        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div
            style={{ fontSize: 12.5, color: 'var(--fg-muted)', lineHeight: 1.65, marginBottom: 6 }}
          >
            <strong style={{ color: 'var(--fg)' }}>{goal.title}</strong> 목표에서 조정이 필요합니다.
            <br />
            에이전트가 작업 방식을 결정하지 못하고 있습니다. 방향을 선택해주세요.
          </div>
          {(['A', 'B'] as const).map(opt => {
            const isSel = selected === opt;
            return (
              <div
                key={opt}
                onClick={() => setAdjSel(prev => ({ ...prev, [adjId]: opt }))}
                style={{
                  padding: '9px 11px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  border: `1.5px solid ${isSel ? 'var(--primary)' : 'var(--border)'}`,
                  background: isSel ? 'var(--primary-soft)' : 'var(--bg)',
                  transition: 'all 120ms',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 13,
                      height: 13,
                      borderRadius: '50%',
                      flexShrink: 0,
                      border: `2px solid ${isSel ? 'var(--primary)' : 'var(--border-strong)'}`,
                      background: isSel ? 'var(--primary)' : 'transparent',
                      boxShadow: isSel ? 'inset 0 0 0 2px var(--bg-elev-1)' : 'none',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: isSel ? 600 : 400,
                      color: isSel ? 'var(--primary-soft-fg)' : 'var(--fg)',
                    }}
                  >
                    {opt === 'A' ? '현재 접근법 유지' : '에이전트 재시도 허용'}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: 'var(--fg-muted)',
                    paddingLeft: 21,
                    marginTop: 3,
                  }}
                >
                  {opt === 'A'
                    ? '현재 진행 중인 방식으로 계속 진행합니다'
                    : '에이전트가 다른 접근 방식을 시도하도록 허용합니다'}
                </div>
              </div>
            );
          })}
          {!isResolved && selected && (
            <button
              type="button"
              onClick={() => setAdjActions(prev => ({ ...prev, [adjId]: selected }))}
              style={{
                height: 30,
                borderRadius: 7,
                background: 'var(--primary)',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'inherit',
                marginTop: 2,
              }}
            >
              {selected}안으로 결정
            </button>
          )}
          {isResolved && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                color: 'var(--fg-muted)',
              }}
            >
              <span style={{ color: 'var(--success)' }}>✓</span> {adjActions[adjId]}안 선택됨 · 처리
              완료
            </div>
          )}
        </div>
      )}

      {/* Fulfilled — output card */}
      {goal.status === 'fulfilled' && (
        <div style={{ padding: '10px 12px' }}>
          <div
            style={{
              background: 'var(--bg-elev-2)',
              borderRadius: 8,
              border: '1px solid var(--border)',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px' }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: 'var(--bg-inset)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontSize: 14,
                }}
              >
                📄
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--fg)' }}>
                  {goal.title} · 산출물
                </div>
                <div style={{ fontSize: 11, color: 'var(--fg-subtle)', marginTop: 1 }}>
                  완료된 목표 산출물
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comments */}
      {adjComments.length > 0 && (
        <div
          style={{
            borderTop: '1px solid var(--border)',
            padding: '8px 12px',
            background: 'var(--bg-subtle)',
          }}
        >
          {adjComments.map((c, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                gap: 8,
                marginBottom: i < adjComments.length - 1 ? 7 : 0,
                alignItems: 'flex-start',
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: 'var(--primary)',
                  color: '#fff',
                  fontSize: 8,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 1,
                }}
              >
                나
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 2 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--fg)' }}>나</span>
                  <span style={{ fontSize: 10, color: 'var(--fg-subtle)' }}>{c.time}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--fg)', lineHeight: 1.5 }}>{c.text}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Comment input */}
      <div
        style={{
          padding: '7px 12px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          gap: 7,
          alignItems: 'center',
          background: 'var(--bg)',
        }}
      >
        <span
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: 'var(--primary)',
            color: '#fff',
            fontSize: 8,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          나
        </span>
        <input
          value={commentInputs[adjId] ?? ''}
          onChange={e => setCommentInputs(prev => ({ ...prev, [adjId]: e.target.value }))}
          onKeyDown={e => {
            if (e.key === 'Enter') addComment();
          }}
          placeholder="코멘트 추가..."
          style={{
            flex: 1,
            background: 'var(--bg-inset)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: '4px 8px',
            fontSize: 11.5,
            color: 'var(--fg)',
            fontFamily: 'inherit',
            outline: 'none',
          }}
        />
        <button
          type="button"
          onClick={addComment}
          style={{
            padding: '3px 10px',
            borderRadius: 5,
            fontSize: 11,
            fontWeight: 600,
            background: 'var(--primary)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          전송
        </button>
      </div>
    </div>
  );
}

// ── MissionDocumentDrawer ─────────────────────────────────────────────────────

export function MissionDocumentDrawer() {
  const closeDocDrawer = useWorkspaceSessionStore(s => s.closeDocDrawer);
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const usersById = useProjectWorkspaceStore(s => s.usersById);
  const documentsById = useProjectWorkspaceStore(s => s.documentsById);
  const rootLabel = useLocalFsStore(s => s.rootLabel);

  const mission = selectedMissionId ? missionsById[selectedMissionId] : undefined;

  const sortedGoals = useMemo(
    () => [...(mission?.goals ?? [])].sort((a, b) => a.order - b.order),
    [mission],
  );

  const doneCount = sortedGoals.filter(g => g.status === 'fulfilled').length;
  const totalCount = sortedGoals.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const sourceDoc = mission?.fromDocId ? documentsById[mission.fromDocId] : undefined;

  // Participants: unique assignees
  const participants = useMemo(() => {
    const ids = [...new Set(sortedGoals.map(g => g.assigneeId).filter(Boolean) as string[])];
    return ids.map(id => usersById[id]).filter(Boolean);
  }, [sortedGoals, usersById]);

  // Selected step (left panel)
  const defaultSelId =
    sortedGoals.find(g => g.status === 'executing' || g.status === 'decision_pending')?.id ??
    sortedGoals[0]?.id;
  const [selId, setSelId] = useState<string | undefined>(defaultSelId);

  const selGoal = sortedGoals.find(g => g.id === selId) ?? sortedGoals[0];
  const selGoalArtifacts = selGoal?.artifacts ?? [];
  const selIdx = sortedGoals.findIndex(g => g.id === selId);
  const selAgent = agentForGoal(selIdx >= 0 ? selIdx : 0);
  const agentMeta = AGENT_META[selAgent];

  // Adjustment / comment state
  const [adjSel, setAdjSel] = useState<Record<string, string>>({});
  const [adjActions, setAdjActions] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, { text: string; time: string }[]>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const missionStatusColor =
    MISSION_STATUS_COLOR[mission?.status ?? 'pending'] ?? 'var(--fg-subtle)';
  const missionStatusLabel = MISSION_STATUS_LABEL[mission?.status ?? 'pending'] ?? '대기';

  const SECTION_LABEL: React.CSSProperties = {
    fontSize: 10,
    color: 'var(--fg-subtle)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    fontWeight: 600,
  };

  return (
    <div className={styles.drawerBackdrop} onClick={closeDocDrawer}>
      <aside
        className={styles.drawer}
        style={{
          width: 'clamp(360px, 34vw, 520px)',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '13px 18px',
            borderBottom: '1px solid var(--border)',
            flexShrink: 0,
            background: 'var(--bg-elev-1)',
          }}
        >
          <span style={{ fontSize: 14 }}>📄</span>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--fg)' }}>미션 문서</span>
          {mission && (
            <span style={{ fontSize: 10.5, color: 'var(--fg-subtle)', fontFamily: 'monospace' }}>
              {mission.id.slice(0, 8)}
            </span>
          )}
          {mission && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 500,
                color: missionStatusColor,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: missionStatusColor,
                  flexShrink: 0,
                }}
              />
              {missionStatusLabel}
            </span>
          )}
          <div style={{ flex: 1 }} />
          <button
            type="button"
            onClick={() => void connectWorkspaceRoot()}
            title={
              rootLabel ? `현재 워크스페이스: ${rootLabel}` : '워크스페이스 프로젝트 경로 설정'
            }
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              cursor: 'pointer',
              padding: '4px 8px',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              color: 'var(--fg)',
              fontSize: 11,
              borderRadius: 7,
            }}
          >
            📁 {rootLabel ? '워크스페이스 변경' : '워크스페이스 설정'}
          </button>
          <button
            type="button"
            onClick={closeDocDrawer}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
              alignItems: 'center',
              color: 'var(--fg-subtle)',
              fontSize: 14,
              borderRadius: 6,
            }}
          >
            ✕
          </button>
        </div>

        {!mission ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              color: 'var(--fg-subtle)',
            }}
          >
            Mission을 선택하면 문서가 표시됩니다.
          </div>
        ) : (
          /* ── Two-pane body ── */
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: '168px 1fr',
              minHeight: 0,
              overflow: 'hidden',
            }}
          >
            {/* ── Left: overview + step list ── */}
            <div
              style={{
                borderRight: '1px solid var(--border)',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ padding: '14px 14px 12px', borderBottom: '1px solid var(--border)' }}>
                {/* Source */}
                <div
                  style={{
                    fontSize: 10.5,
                    color: 'var(--fg-subtle)',
                    fontFamily: 'monospace',
                    marginBottom: 7,
                  }}
                >
                  {sourceDoc ? `📄 ${sourceDoc.title.split(' · ')[0]}` : '워크스페이스'}
                </div>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    lineHeight: 1.35,
                    marginBottom: 6,
                    color: 'var(--fg)',
                  }}
                >
                  {mission.title}
                </div>

                {/* Progress */}
                <div style={{ marginBottom: 10 }}>
                  <div
                    style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}
                  >
                    <span style={SECTION_LABEL}>진행률</span>
                    <span
                      style={{ fontSize: 10.5, color: 'var(--fg-subtle)', fontFamily: 'monospace' }}
                    >
                      {doneCount}/{totalCount} · {pct}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 4,
                      background: 'var(--bg-inset)',
                      borderRadius: 999,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        background: 'var(--primary)',
                        borderRadius: 999,
                        transition: 'width 300ms',
                      }}
                    />
                  </div>
                </div>

                {/* Participants */}
                {participants.length > 0 && (
                  <>
                    <div style={{ ...SECTION_LABEL, marginBottom: 7 }}>참여자</div>
                    <div
                      style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 4 }}
                    >
                      {participants.map(u => (
                        <div
                          key={u!.userId}
                          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                        >
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: '50%',
                              background: 'var(--primary)',
                              color: '#fff',
                              fontSize: 9,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {initials(u!.displayName)}
                          </span>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--fg)' }}>
                              {u!.displayName}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Step list */}
              <div style={{ flex: 1, padding: '8px 4px' }}>
                <div style={{ ...SECTION_LABEL, padding: '0 10px', marginBottom: 5 }}>
                  진행 단계
                </div>
                {sortedGoals.map((g, i) => {
                  const isDone = g.status === 'fulfilled';
                  const isActive = g.status === 'executing';
                  const isWarn = g.status === 'decision_pending';
                  const isSel = selId === g.id;
                  const agent = AGENT_META[agentForGoal(i)];
                  const pendAdj = isWarn ? 1 : 0;
                  const outCount = isDone ? 1 : 0;

                  return (
                    <div
                      key={g.id}
                      onClick={() => setSelId(g.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        padding: '7px 10px',
                        borderRadius: 6,
                        cursor: 'pointer',
                        background: isSel ? 'var(--primary-soft)' : 'transparent',
                        transition: 'background 100ms',
                      }}
                    >
                      {/* Status indicator */}
                      <div
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          flexShrink: 0,
                          marginTop: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: isDone
                            ? 'var(--success)'
                            : isActive
                              ? 'var(--primary)'
                              : isWarn
                                ? 'var(--warn)'
                                : 'var(--bg-elev-1)',
                          border: `1.5px solid ${isDone ? 'var(--success)' : isActive ? 'var(--primary)' : isWarn ? 'var(--warn)' : 'var(--border-strong)'}`,
                        }}
                      >
                        {isDone ? (
                          <span style={{ color: '#fff', fontSize: 8 }}>✓</span>
                        ) : isActive ? (
                          <span
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: '50%',
                              background: 'white',
                              display: 'block',
                            }}
                          />
                        ) : isWarn ? (
                          <span style={{ color: '#fff', fontSize: 8, fontWeight: 700 }}>!</span>
                        ) : (
                          <span style={{ fontSize: 8, color: 'var(--fg-subtle)', fontWeight: 700 }}>
                            {i + 1}
                          </span>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: isSel || isActive ? 600 : 400,
                            color: isDone ? 'var(--fg-muted)' : 'var(--fg)',
                            lineHeight: 1.4,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {g.title}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            marginTop: 2,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ fontSize: 9, color: agent.color }}>
                            {agent.icon} {agent.name.split(' ')[0]}
                          </span>
                          {pendAdj > 0 && (
                            <span
                              style={{
                                fontSize: 9,
                                background: 'rgba(227,165,58,0.15)',
                                color: 'var(--warn)',
                                padding: '1px 4px',
                                borderRadius: 3,
                                fontWeight: 600,
                              }}
                            >
                              조정 {pendAdj}
                            </span>
                          )}
                          {outCount > 0 && (
                            <span
                              style={{
                                fontSize: 9,
                                background: 'rgba(59,179,113,0.1)',
                                color: 'var(--success)',
                                padding: '1px 4px',
                                borderRadius: 3,
                                fontWeight: 600,
                              }}
                            >
                              산출물 {outCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Right: step detail + adjustments ── */}
            <div style={{ overflowY: 'auto', padding: '16px 18px' }}>
              {selGoal ? (
                <>
                  {/* Step header */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                      <span
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: 6,
                          background: agentMeta.color + '22',
                          color: agentMeta.color,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          flexShrink: 0,
                        }}
                      >
                        {agentMeta.icon}
                      </span>
                      <span style={{ fontSize: 12, color: agentMeta.color, fontWeight: 500 }}>
                        {agentMeta.name}
                      </span>
                      {selGoal.status === 'fulfilled' && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 500,
                            color: 'var(--success)',
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: 'var(--success)',
                              flexShrink: 0,
                            }}
                          />
                          완료
                        </span>
                      )}
                      {selGoal.status === 'executing' && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 500,
                            color: 'var(--info)',
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: 'var(--info)',
                              flexShrink: 0,
                            }}
                          />
                          진행 중
                        </span>
                      )}
                      {selGoal.status === 'decision_pending' && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 500,
                            color: 'var(--warn)',
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: 'var(--warn)',
                              flexShrink: 0,
                            }}
                          />
                          조정 필요
                        </span>
                      )}
                      {selGoal.status === 'planned' && (
                        <span style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>대기</span>
                      )}
                      {(selGoal.status === 'executing' || selGoal.status === 'decision_pending') &&
                        selGoal.progress > 0 && (
                          <span
                            style={{
                              marginLeft: 'auto',
                              fontSize: 11.5,
                              color: 'var(--primary)',
                              fontWeight: 600,
                              fontFamily: 'monospace',
                            }}
                          >
                            {selGoal.progress}%
                          </span>
                        )}
                    </div>
                    <div
                      style={{ fontSize: 15, fontWeight: 700, marginBottom: 5, color: 'var(--fg)' }}
                    >
                      {selGoal.title}
                    </div>
                    {selGoal.eta && (
                      <div style={{ fontSize: 11, color: 'var(--fg-subtle)' }}>
                        마감 · {selGoal.eta}
                      </div>
                    )}
                    {selGoal.progress > 0 && selGoal.status !== 'fulfilled' && (
                      <div
                        style={{
                          marginTop: 8,
                          height: 4,
                          background: 'var(--bg-inset)',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${selGoal.progress}%`,
                            background: GOAL_STATUS_COLOR[selGoal.status] ?? 'var(--primary)',
                            borderRadius: 999,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Outputs section */}
                  {(selGoalArtifacts.length > 0 || selGoal.status === 'fulfilled') && (
                    <div style={{ marginBottom: 18 }}>
                      <div style={{ ...SECTION_LABEL, marginBottom: 8 }}>산출물</div>
                      <div
                        style={{
                          background: 'var(--bg-elev-2)',
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          overflow: 'hidden',
                        }}
                      >
                        {selGoalArtifacts.length > 0 ? (
                          selGoalArtifacts.map((artifact, artifactIndex) => (
                            <div
                              key={artifact.id}
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 10,
                                padding: '10px 12px',
                                borderTop:
                                  artifactIndex > 0 ? '1px solid var(--border)' : undefined,
                              }}
                            >
                              <span
                                style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: 6,
                                  background: 'var(--bg-inset)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                  fontSize: 14,
                                }}
                              >
                                {artifact.kind === 'code' || artifact.kind === 'diff'
                                  ? '💻'
                                  : artifact.kind === 'image'
                                    ? '🖼️'
                                    : artifact.kind === 'link'
                                      ? '🔗'
                                      : '📄'}
                              </span>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: 12.5,
                                    fontWeight: 600,
                                    color: 'var(--fg)',
                                  }}
                                >
                                  {artifact.label}
                                </div>
                                {artifact.preview && (
                                  <div
                                    style={{
                                      fontSize: 11.5,
                                      color: 'var(--fg-muted)',
                                      marginTop: 3,
                                      lineHeight: 1.5,
                                    }}
                                  >
                                    {artifact.preview}
                                  </div>
                                )}
                                {artifact.content && (
                                  <details style={{ marginTop: 7 }}>
                                    <summary
                                      style={{
                                        cursor: 'pointer',
                                        fontSize: 11,
                                        color: 'var(--primary)',
                                      }}
                                    >
                                      실제 산출물 보기
                                    </summary>
                                    <pre
                                      style={{
                                        margin: '7px 0 0',
                                        padding: 9,
                                        maxHeight: 280,
                                        overflow: 'auto',
                                        whiteSpace: 'pre-wrap',
                                        overflowWrap: 'anywhere',
                                        borderRadius: 6,
                                        background: 'var(--bg-inset)',
                                        color: 'var(--fg-muted)',
                                        fontSize: 11,
                                        lineHeight: 1.55,
                                      }}
                                    >
                                      {artifact.content}
                                    </pre>
                                  </details>
                                )}
                                {artifact.ref && /^https?:\/\//i.test(artifact.ref) ? (
                                  <a
                                    href={artifact.ref}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{ fontSize: 11, color: 'var(--primary)' }}
                                  >
                                    원본 열기
                                  </a>
                                ) : artifact.ref ? (
                                  <div
                                    style={{
                                      marginTop: 5,
                                      fontSize: 10.5,
                                      color: 'var(--fg-subtle)',
                                      fontFamily: 'monospace',
                                      overflowWrap: 'anywhere',
                                    }}
                                  >
                                    {artifact.ref}
                                  </div>
                                ) : null}
                                {artifact.evidence.length > 0 && (
                                  <div
                                    style={{
                                      marginTop: 6,
                                      fontSize: 10.5,
                                      color: 'var(--fg-subtle)',
                                    }}
                                  >
                                    검증 · {artifact.evidence.join(' · ')}
                                  </div>
                                )}
                              </div>
                              <span
                                style={{
                                  fontSize: 10,
                                  padding: '2px 7px',
                                  borderRadius: 999,
                                  fontWeight: 600,
                                  background: 'rgba(59,179,113,0.15)',
                                  color: 'var(--success)',
                                  flexShrink: 0,
                                }}
                              >
                                {artifact.kind}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div
                            style={{
                              padding: '10px 12px',
                              fontSize: 11.5,
                              color: 'var(--fg-subtle)',
                            }}
                          >
                            Goal은 완료되었지만 연결된 런타임 산출물이 없습니다.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Adjustment cards (decision_pending) */}
                  {(selGoal.status === 'decision_pending' || selGoal.status === 'executing') && (
                    <div>
                      <div style={{ ...SECTION_LABEL, marginBottom: 8 }}>에이전트 조정 요청</div>
                      <AdjCard
                        goal={selGoal}
                        agentKind={selAgent}
                        adjSel={adjSel}
                        setAdjSel={setAdjSel}
                        adjActions={adjActions}
                        setAdjActions={setAdjActions}
                        comments={comments}
                        setComments={setComments}
                        commentInputs={commentInputs}
                        setCommentInputs={setCommentInputs}
                      />
                    </div>
                  )}

                  {/* Pending — nothing yet */}
                  {selGoal.status === 'planned' && (
                    <div style={{ padding: '32px 0', textAlign: 'center' }}>
                      <span style={{ fontSize: 32, opacity: 0.3 }}>🕐</span>
                      <div style={{ marginTop: 10, fontSize: 13, color: 'var(--fg-subtle)' }}>
                        이전 단계 완료 후 시작됩니다
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div
                  style={{
                    padding: '32px 0',
                    textAlign: 'center',
                    fontSize: 13,
                    color: 'var(--fg-subtle)',
                  }}
                >
                  단계를 선택해 주세요
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Footer ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '11px 18px',
            borderTop: '1px solid var(--border)',
            flexShrink: 0,
            background: 'var(--bg-elev-2)',
          }}
        >
          <button
            type="button"
            onClick={closeDocDrawer}
            style={{
              height: 28,
              padding: '0 12px',
              borderRadius: 6,
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--fg-muted)',
              fontSize: 12,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            닫기
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              style={{
                height: 28,
                padding: '0 12px',
                borderRadius: 6,
                background: 'var(--bg-elev-1)',
                border: '1px solid var(--border)',
                color: 'var(--fg)',
                fontSize: 12,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              v0.1 다운로드
            </button>
            <button
              type="button"
              style={{
                height: 28,
                padding: '0 12px',
                borderRadius: 6,
                background: 'var(--primary)',
                border: 'none',
                color: '#fff',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              ▶ 워크스페이스 열기
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
