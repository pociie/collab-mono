'use client';

/**
 * MissionDndSurface — Phase 7 items 6·9-11 (SSD-14)
 *
 * A DndContext that wraps the three mission board lanes and handles
 * goal card dragging between pool and mine.
 *
 * Lane rules:
 *   pool  — droppable, goal cards draggable  (accepts mine → pool drops)
 *   mine  — droppable, goal cards draggable  (accepts pool → mine drops)
 *   others — read-only, neither droppable nor draggable (Phase 7 item 11)
 *
 * On drag-end the surface calls assignMissionWorkflow or unassignMissionWorkflow.
 * Optimistic updates are applied inside the workflow (Phase 7 item 5).
 */

import { useState, useMemo, useCallback } from 'react';
import type { ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import {
  assignMissionWorkflow,
  unassignMissionWorkflow,
} from '@/application/workflows/mission-commands';
import { MissionDndContext, type MissionLaneId } from './mission-dnd-context';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';

// ── DragPreview ───────────────────────────────────────────────────────────────

function GoalDragPreview({ goalId }: { goalId: string }) {
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  let title = '';
  for (const mission of Object.values(missionsById)) {
    const goal = mission.goals.find(g => g.id === goalId);
    if (goal) {
      title = goal.title;
      break;
    }
  }
  return (
    <div
      style={{
        padding: '8px 12px',
        background: 'var(--bg-elev-1)',
        border: '1.5px solid var(--primary)',
        borderRadius: 8,
        boxShadow: 'var(--shadow-lg)',
        fontSize: 13,
        fontWeight: 500,
        color: 'var(--fg)',
        opacity: 0.92,
        minWidth: 160,
        maxWidth: 260,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
      {title}
    </div>
  );
}

// ── MissionDndSurface ─────────────────────────────────────────────────────────

interface MissionDndSurfaceProps {
  children: ReactNode;
}

/**
 * Wraps the pool + mine + others lanes in a single DndContext.
 * Nested inside LayoutBoard's DndContext without conflict.
 */
export function MissionDndSurface({ children }: MissionDndSurfaceProps) {
  const [draggingGoalId, setDraggingGoalId] = useState<string | null>(null);
  const [draggingFromLane, setDraggingFromLane] = useState<MissionLaneId | null>(null);
  const [overLaneId, setOverLaneId] = useState<MissionLaneId | null>(null);

  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const executor = useMutationExecutor();

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const findMissionForGoal = useCallback(
    (goalId: string) => {
      for (const mission of Object.values(missionsById)) {
        if (mission.goals.some(g => g.id === goalId)) return mission;
      }
      return null;
    },
    [missionsById],
  );

  function handleDragStart({ active }: DragStartEvent) {
    if (!authority.canWrite) return;
    const data = active.data.current as { lane?: MissionLaneId } | undefined;
    setDraggingGoalId(active.id as string);
    setDraggingFromLane(data?.lane ?? null);
  }

  function handleDragOver({ over }: DragOverEvent) {
    const id = over?.id as MissionLaneId | undefined;
    setOverLaneId(id === 'pool' || id === 'mine' ? id : null);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const goalId = active.id as string;
    const fromLane = (active.data.current as { lane?: MissionLaneId } | undefined)?.lane;
    const toLane = over?.id as MissionLaneId | undefined;

    setDraggingGoalId(null);
    setDraggingFromLane(null);
    setOverLaneId(null);

    if (!authority.canWrite || !fromLane || !toLane || fromLane === toLane) return;
    if (toLane === 'others') return;

    const mission = findMissionForGoal(goalId);
    if (!mission) return;

    if (fromLane === 'pool' && toLane === 'mine') {
      void executor.runSettled(assignMissionWorkflow, {
        goalId,
        missionId: mission.id,
        assigneeId: currentUserId,
      });
    } else if (fromLane === 'mine' && toLane === 'pool') {
      void executor.runSettled(unassignMissionWorkflow, {
        goalId,
        missionId: mission.id,
      });
    }
  }

  const state = useMemo(
    () => ({ canWrite: authority.canWrite, draggingGoalId, draggingFromLane, overLaneId }),
    [authority.canWrite, draggingGoalId, draggingFromLane, overLaneId],
  );

  return (
    <MissionDndContext.Provider value={state}>
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        {children}
        <DragOverlay dropAnimation={{ duration: 150, easing: 'cubic-bezier(0.2,0,0,1)' }}>
          {draggingGoalId && <GoalDragPreview goalId={draggingGoalId} />}
        </DragOverlay>
      </DndContext>
    </MissionDndContext.Provider>
  );
}
