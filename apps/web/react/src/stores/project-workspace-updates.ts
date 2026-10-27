import type {
  GoalStatusDto,
  WorkspaceDocumentSnapshotDto,
  WorkspaceGoalArtifactSnapshotDto,
  WorkspaceGoalSnapshotDto,
  WorkspaceMissionSnapshotDto,
} from '@collab/app-board';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';

export interface WorkspaceScopeSnapshot {
  teamId: string;
  projectId: string;
  userId: string;
}

export type WorkspaceGoalPatch = Partial<{
  assigneeId: string | undefined;
  status: GoalStatusDto;
  progress: number;
  artifacts: WorkspaceGoalArtifactSnapshotDto[];
}>;

export function getWorkspaceScopeSnapshot(): WorkspaceScopeSnapshot {
  const { activeTeamId, activeProjectId, currentUserId } = useProjectWorkspaceStore.getState();
  return { teamId: activeTeamId, projectId: activeProjectId, userId: currentUserId };
}

export function selectWorkspaceTeam(teamId: string): boolean {
  return useProjectWorkspaceStore.getState().selectTeam(teamId);
}

export function updateWorkspaceAssignedWorkAreas(ids: string[]): void {
  useProjectWorkspaceStore.getState().updateAssignedWorkAreas(ids);
}

export function getWorkspaceDocumentSnapshot(
  documentId: string | undefined,
): WorkspaceDocumentSnapshotDto | undefined {
  if (!documentId) return undefined;
  return useProjectWorkspaceStore.getState().documentsById[documentId];
}

export function getWorkspaceGoalSnapshot(
  missionId: string,
  goalId: string,
): WorkspaceGoalSnapshotDto | undefined {
  return useProjectWorkspaceStore
    .getState()
    .missionsById[missionId]?.goals.find(goal => goal.id === goalId);
}

export function patchWorkspaceMissionGoal(
  missionId: string,
  goalId: string,
  patch: WorkspaceGoalPatch,
): void {
  useProjectWorkspaceStore.setState(state => {
    const mission = state.missionsById[missionId];
    if (!mission) return state;
    return {
      missionsById: {
        ...state.missionsById,
        [missionId]: {
          ...mission,
          goals: mission.goals.map(goal => (goal.id === goalId ? { ...goal, ...patch } : goal)),
        },
      },
    };
  });
}

export function patchWorkspaceMissionStatus(
  missionId: string,
  status: WorkspaceMissionSnapshotDto['status'],
): void {
  useProjectWorkspaceStore.setState(state => {
    const mission = state.missionsById[missionId];
    if (!mission) return state;
    return {
      missionsById: {
        ...state.missionsById,
        [missionId]: { ...mission, status },
      },
    };
  });
}

export function getWorkspaceSlotPluginMap(): Record<string, string[]> {
  return useProjectWorkspaceStore.getState().slotPluginMap;
}

export function patchWorkspaceSlotPluginMap(map: Record<string, string[]>): void {
  useProjectWorkspaceStore.getState().patchSlotPluginMap(map);
}
