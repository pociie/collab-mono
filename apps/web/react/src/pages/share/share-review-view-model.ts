import { useMemo } from 'react';
import type {
  WorkspaceGoalSnapshotDto,
  WorkspaceMissionSnapshotDto,
} from '@collab/app-workspace-api';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';

export type ShareReviewMode = 'comment' | 'edit';

export interface ShareGoalView {
  id: string;
  missionId: string;
  title: string;
  status: WorkspaceGoalSnapshotDto['status'];
  progress: number;
  assigneeName?: string;
  due?: string;
  sourceLabel: string;
}

export interface ShareMissionReviewView {
  id: string;
  title: string;
  status: WorkspaceMissionSnapshotDto['status'];
  workAreaLabel: string;
  sourceDocumentTitle?: string;
  reportId?: string;
  goals: ShareGoalView[];
  progress: number;
  openDecisionCount: number;
}

export interface ShareCommentThreadView {
  id: string;
  anchorLabel: string;
  title: string;
  status: 'blocked';
  description: string;
}

export interface ShareReviewViewModel {
  unloaded: boolean;
  missionCount: number;
  goalCount: number;
  openDecisionCount: number;
  selectedMissionId?: string;
  selectedMission?: ShareMissionReviewView;
  missions: ShareMissionReviewView[];
  comments: ShareCommentThreadView[];
}

function statusProgress(status: WorkspaceGoalSnapshotDto['status'], progress: number): number {
  if (status === 'fulfilled') return 100;
  if (status === 'rejected') return 0;
  return Math.max(0, Math.min(100, progress));
}

function goalToView(
  goal: WorkspaceGoalSnapshotDto,
  mission: WorkspaceMissionSnapshotDto,
  usersById: Record<string, { displayName: string }>,
): ShareGoalView {
  return {
    id: goal.id,
    missionId: mission.id,
    title: goal.title,
    status: goal.status,
    progress: statusProgress(goal.status, goal.progress),
    assigneeName: goal.assigneeId ? usersById[goal.assigneeId]?.displayName : undefined,
    due: goal.due,
    sourceLabel: goal.source === 'manual' ? 'manual' : mission.source,
  };
}

function missionProgress(goals: ShareGoalView[]): number {
  if (goals.length === 0) return 0;
  const total = goals.reduce((sum, goal) => sum + goal.progress, 0);
  return Math.round(total / goals.length);
}

function commentThreadsFor(missions: ShareMissionReviewView[]): ShareCommentThreadView[] {
  return missions
    .flatMap(mission =>
      mission.goals
        .filter(goal => goal.status === 'decision_pending')
        .map(goal => ({
          id: `pending:${goal.id}`,
          anchorLabel: goal.title,
          title: 'Review comment command required',
          status: 'blocked' as const,
          description: `${mission.title}의 '${goal.title}' 목표는 decision_pending 상태입니다. Inline comment 저장은 ReportReviewDto와 comment command가 준비된 뒤 활성화합니다.`,
        })),
    )
    .slice(0, 6);
}

export function useShareReviewViewModel(): ShareReviewViewModel {
  const revision = useProjectWorkspaceStore(state => state.revision);
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(state => state.activeProjectId);
  const missionIds = useProjectWorkspaceStore(state => state.missionIds);
  const missionsById = useProjectWorkspaceStore(state => state.missionsById);
  const usersById = useProjectWorkspaceStore(state => state.usersById);
  const documentsById = useProjectWorkspaceStore(state => state.documentsById);
  const workAreasById = useProjectWorkspaceStore(state => state.workAreasById);
  const selectedMissionId = useWorkspaceMissionUiStore(state => state.selectedMissionId);

  return useMemo(() => {
    const missions = missionIds
      .map(id => missionsById[id])
      .filter(
        (mission): mission is WorkspaceMissionSnapshotDto =>
          mission !== undefined &&
          mission.teamId === activeTeamId &&
          mission.projectId === activeProjectId,
      )
      .map((mission): ShareMissionReviewView => {
        const goals = mission.goals
          .slice()
          .sort((a, b) => a.order - b.order)
          .map(goal => goalToView(goal, mission, usersById));
        return {
          id: mission.id,
          title: mission.title,
          status: mission.status,
          workAreaLabel: mission.workAreaId
            ? (workAreasById[mission.workAreaId]?.label ?? 'Unassigned')
            : 'Project',
          sourceDocumentTitle: mission.fromDocId
            ? documentsById[mission.fromDocId]?.title
            : undefined,
          reportId: mission.reportId,
          goals,
          progress: missionProgress(goals),
          openDecisionCount: goals.filter(goal => goal.status === 'decision_pending').length,
        };
      })
      .sort((a, b) => b.openDecisionCount - a.openDecisionCount || a.title.localeCompare(b.title));
    const selectedMission =
      missions.find(mission => mission.id === selectedMissionId) ?? missions[0];
    const comments = commentThreadsFor(missions);

    return {
      unloaded: revision === 'unloaded',
      missionCount: missions.length,
      goalCount: missions.reduce((sum, mission) => sum + mission.goals.length, 0),
      openDecisionCount: missions.reduce((sum, mission) => sum + mission.openDecisionCount, 0),
      selectedMissionId: selectedMission?.id,
      selectedMission,
      missions,
      comments,
    };
  }, [
    activeProjectId,
    activeTeamId,
    documentsById,
    missionIds,
    missionsById,
    revision,
    selectedMissionId,
    usersById,
    workAreasById,
  ]);
}
