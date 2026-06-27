import { useMemo } from 'react';
import type {
  WorkspaceMissionSnapshotDto,
  WorkspaceGoalSnapshotDto,
} from '@collab/workspace-contracts';
import type { MissionWorkspaceSummaryDto } from '@collab/workspace-contracts';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useMissionExecutionQuery } from '@/application/queries/use-mission-execution-query';

// ── Goal progress from snapshot ───────────────────────────────────────────────

export interface GoalProgressSummary {
  total: number;
  fulfilled: number;
  label: string;
}

export function computeGoalProgress(
  goals: WorkspaceGoalSnapshotDto[],
): GoalProgressSummary {
  const total = goals.length;
  const fulfilled = goals.filter(g => g.status === 'fulfilled').length;
  return { total, fulfilled, label: `${fulfilled} / ${total} Goals` };
}

// ── Selected mission summary (from snapshot) ──────────────────────────────────

export interface SelectedMissionSummary {
  id: string;
  title: string;
  status: WorkspaceMissionSnapshotDto['status'];
  goalProgress: GoalProgressSummary;
}

export function useSelectedMissionSummary(): SelectedMissionSummary | undefined {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);

  return useMemo(() => {
    if (!selectedMissionId) return undefined;
    const mission = missionsById[selectedMissionId];
    if (!mission) return undefined;
    return {
      id: mission.id,
      title: mission.title,
      status: mission.status,
      goalProgress: computeGoalProgress(mission.goals),
    };
  }, [selectedMissionId, missionsById]);
}

// ── Execution summary (from React Query) ─────────────────────────────────────

export interface ExecutionGoalSummary {
  id: string;
  title: string;
  order: number;
  status: MissionWorkspaceSummaryDto['goals'][number]['status'];
  pendingAdjustmentCount: number;
  outputCount: number;
}

export interface MissionExecutionSummary {
  goals: ExecutionGoalSummary[];
  totalPendingAdjustments: number;
  totalOutputCount: number;
  blockingAdjustmentCount: number;
  isLoading: boolean;
  isError: boolean;
}

export function useMissionExecutionSummary(): MissionExecutionSummary {
  const { data, isLoading, isError } = useMissionExecutionQuery();

  return useMemo((): MissionExecutionSummary => {
    if (!data) {
      return {
        goals: [],
        totalPendingAdjustments: 0,
        totalOutputCount: 0,
        blockingAdjustmentCount: 0,
        isLoading,
        isError,
      };
    }

    const goals: ExecutionGoalSummary[] = data.goals.map(g => ({
      id: g.id,
      title: g.title,
      order: g.order,
      status: g.status,
      pendingAdjustmentCount: g.pendingAdjustmentCount,
      outputCount: g.outputCount,
    }));

    const totalPendingAdjustments = goals.reduce(
      (sum, g) => sum + g.pendingAdjustmentCount,
      0,
    );
    const totalOutputCount = goals.reduce((sum, g) => sum + g.outputCount, 0);

    // decision_pending goals are blocking
    const blockingAdjustmentCount = goals.filter(
      g => g.status === 'decision_pending',
    ).length;

    return {
      goals,
      totalPendingAdjustments,
      totalOutputCount,
      blockingAdjustmentCount,
      isLoading,
      isError,
    };
  }, [data, isLoading, isError]);
}
