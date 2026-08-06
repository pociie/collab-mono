'use client';

/**
 * Mission board lane components — Phase 7 items 2·6·9-11 (SSD-14)
 *
 * Three lanes classified by goal.assigneeId (Phase 7 item 2):
 *   MissionPoolBoard   — pool  (unassigned)   droppable + draggable
 *   ActiveMissionBoard — mine  (current user) droppable + draggable
 *   PendingMissionBoard — others (other users) read-only (Phase 7 item 11)
 *
 * DnD is provided by MissionDndSurface (the parent DndContext).
 * Draggable cards call into useDraggable; droppable lanes use useDroppable.
 */

import type { CSSProperties } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import {
  useMissionBoardProjection,
  type GoalView,
} from '@/application/selectors/mission-board-selectors';
import { useCallback } from 'react';
import { useMissionDndState } from './mission-dnd-context';
import { MissionLaneSlot } from '@/pages/dashboard/dashboard-slots';
import type { DashboardMissionLane } from '@/pages/dashboard/dashboard-view-model';
import goalCardStyles from '@/pages/dashboard/components/workspace/goal-card.module.css';

type GoalCardClassNames = {
  root?: string;
  header?: string;
  title?: string;
  statusBadge?: string;
  statusDot?: string;
  meta?: string;
  progressWrap?: string;
  progressFill?: string;
  progressLabel?: string;
  eta?: string;
  agentList?: string;
  agentBadge?: string;
  owner?: string;
  ownerAvatar?: string;
  list?: string;
  empty?: string;
};

// ── Shared CSS class names ────────────────────────────────────────────────────

const GOAL_CARD_CLASS_NAMES: GoalCardClassNames = {
  root: goalCardStyles.root,
  header: goalCardStyles.header,
  title: goalCardStyles.title,
  statusBadge: goalCardStyles.statusBadge,
  statusDot: goalCardStyles.statusDot,
  meta: goalCardStyles.meta,
  progressWrap: goalCardStyles.progressWrap,
  progressFill: goalCardStyles.progressFill,
  progressLabel: goalCardStyles.progressLabel,
  eta: goalCardStyles.eta,
  agentList: goalCardStyles.agentList,
  agentBadge: goalCardStyles.agentBadge,
  owner: goalCardStyles.owner,
  ownerAvatar: goalCardStyles.ownerAvatar,
  list: goalCardStyles.list,
  empty: goalCardStyles.empty,
};

// ── Lane shell builders ───────────────────────────────────────────────────────

function poolLaneMeta(count: number): DashboardMissionLane {
  return {
    id: 'pool',
    label: 'Mission Pool',
    subtitle: `${count}개 미할당`,
    count,
    color: 'var(--primary)',
  };
}

function mineLaneMeta(displayName: string, count: number): DashboardMissionLane {
  return { id: 'mine', label: '내 작업', subtitle: displayName, count, color: 'var(--success)' };
}

function othersLaneMeta(count: number): DashboardMissionLane {
  return {
    id: 'others',
    label: '팀원 작업',
    subtitle: '다른 팀원에게 할당됨',
    count,
    color: 'var(--fg-subtle)',
  };
}

// ── Draggable goal card ───────────────────────────────────────────────────────

interface DraggableGoalCardProps {
  goal: GoalView;
  lane: 'pool' | 'mine';
  classNames: GoalCardClassNames;
}

function DraggableGoalCard({ goal, lane, classNames }: DraggableGoalCardProps) {
  const selectMission = useWorkspaceMissionUiStore(s => s.selectMission);
  const setMissionEditorOpen = useWorkspaceMissionUiStore(s => s.setMissionEditorOpen);
  const missionStatus = goal.missionStatus;

  const openEditor = useCallback(() => {
    selectMission(goal.missionId);
    setMissionEditorOpen(true);
  }, [goal.missionId, selectMission, setMissionEditorOpen]);

  const { canWrite } = useMissionDndState();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: goal.id,
    data: { lane },
    disabled: !canWrite,
  });

  const style: CSSProperties = {
    opacity: isDragging ? 0.3 : 1,
    cursor: canWrite ? 'grab' : 'default',
    touchAction: canWrite ? 'none' : 'auto',
  };

  // Goal card content — mirrors GoalCard from goal-workspace-list.tsx
  const STATUS_COLOR: Record<string, string> = {
    planned: 'var(--fg-subtle)',
    executing: 'var(--primary)',
    decision_pending: 'var(--warn)',
    fulfilled: 'var(--success)',
    rejected: 'var(--danger)',
  };
  const STATUS_LABEL: Record<string, string> = {
    planned: '대기',
    executing: '진행',
    decision_pending: '조정',
    fulfilled: '완료',
    rejected: '반려',
  };

  const statusColor = STATUS_COLOR[goal.status] ?? 'var(--fg-subtle)';
  const rootStyle: CSSProperties = {
    '--status-color': goal.progress === 100 ? 'var(--success)' : statusColor,
    '--progress': `${goal.progress}%`,
  } as CSSProperties;

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <div
        className={classNames.root}
        style={rootStyle}
        data-status={goal.status}
        data-mission-status={missionStatus}
        onClick={openEditor}
        role="button"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') openEditor();
        }}
      >
        <div className={classNames.header}>
          <span className={classNames.title}>{goal.title}</span>
          {goal.eta && <span className={classNames.eta}>{goal.eta}</span>}
        </div>
        <div className={classNames.progressWrap}>
          {goal.owner ? (
            <span className={classNames.owner}>
              {goal.ownerInitials && (
                <span className={classNames.ownerAvatar} style={{ background: goal.ownerColor }}>
                  {goal.ownerInitials}
                </span>
              )}
              {goal.owner}
            </span>
          ) : (
            <span className={classNames.statusBadge}>
              <span className={classNames.statusDot} />
              {STATUS_LABEL[goal.status] ?? goal.status}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Draggable goal list ───────────────────────────────────────────────────────

interface DraggableGoalListProps {
  goals: GoalView[];
  lane: 'pool' | 'mine';
  classNames: GoalCardClassNames;
}

function DraggableGoalList({ goals, lane, classNames }: DraggableGoalListProps) {
  if (goals.length === 0) {
    return <div className={classNames.empty}>목표 없음</div>;
  }
  return (
    <div className={classNames.list}>
      {goals.map(goal => (
        <DraggableGoalCard key={goal.id} goal={goal} lane={lane} classNames={classNames} />
      ))}
    </div>
  );
}

function GoalWorkspaceList({
  goals,
  classNames,
}: {
  goals: GoalView[];
  classNames: GoalCardClassNames;
}) {
  if (goals.length === 0) {
    return <div className={classNames.empty}>목표 없음</div>;
  }
  return (
    <div className={classNames.list}>
      {goals.map(goal => (
        <div
          key={goal.id}
          className={classNames.root}
          style={
            {
              '--status-color': goal.progress === 100 ? 'var(--success)' : 'var(--fg-subtle)',
              '--progress': `${goal.progress}%`,
            } as CSSProperties
          }
          data-status={goal.status}
          data-mission-status={goal.missionStatus}
        >
          <div className={classNames.header}>
            <span className={classNames.title}>{goal.title}</span>
            {goal.eta && <span className={classNames.eta}>{goal.eta}</span>}
          </div>
          <div className={classNames.progressWrap}>
            {goal.owner ? (
              <span className={classNames.owner}>
                {goal.ownerInitials && (
                  <span className={classNames.ownerAvatar} style={{ background: goal.ownerColor }}>
                    {goal.ownerInitials}
                  </span>
                )}
                {goal.owner}
              </span>
            ) : (
              <span className={classNames.statusBadge}>
                <span className={classNames.statusDot} />
                {goal.status}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Droppable lane shell ──────────────────────────────────────────────────────

interface DroppableLaneBodyProps {
  laneId: 'pool' | 'mine';
  children: React.ReactNode;
}

function DroppableLaneBody({ laneId, children }: DroppableLaneBodyProps) {
  const { canWrite, overLaneId } = useMissionDndState();
  const { setNodeRef, isOver } = useDroppable({ id: laneId, disabled: !canWrite });

  const style: CSSProperties = {
    flex: 1,
    minHeight: 0,
    padding: '2px 2px',
    borderRadius: 6,
    transition: 'background 140ms ease',
    background:
      isOver || overLaneId === laneId ? 'var(--primary-a10, rgba(80,120,255,0.08))' : 'transparent',
  };

  return (
    <div ref={setNodeRef} style={style}>
      {children}
    </div>
  );
}

// ── Lane components ───────────────────────────────────────────────────────────

export function MissionPoolBoard() {
  const { pool } = useMissionBoardProjection();
  return (
    <MissionLaneSlot lane={poolLaneMeta(pool.length)} colorIndex={0}>
      <DroppableLaneBody laneId="pool">
        <DraggableGoalList goals={pool} lane="pool" classNames={GOAL_CARD_CLASS_NAMES} />
      </DroppableLaneBody>
    </MissionLaneSlot>
  );
}

export function ActiveMissionBoard() {
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const usersById = useProjectWorkspaceStore(s => s.usersById);
  const { mine } = useMissionBoardProjection();
  const displayName = usersById[currentUserId]?.displayName ?? '';
  return (
    <MissionLaneSlot lane={mineLaneMeta(displayName, mine.length)} colorIndex={1}>
      <DroppableLaneBody laneId="mine">
        <DraggableGoalList goals={mine} lane="mine" classNames={GOAL_CARD_CLASS_NAMES} />
      </DroppableLaneBody>
    </MissionLaneSlot>
  );
}

export function PendingMissionBoard() {
  const { others } = useMissionBoardProjection();
  return (
    <MissionLaneSlot lane={othersLaneMeta(others.length)} colorIndex={2}>
      {/* others lane is read-only — no droppable, no draggable (Phase 7 item 11) */}
      <GoalWorkspaceList goals={others} classNames={GOAL_CARD_CLASS_NAMES} />
    </MissionLaneSlot>
  );
}
