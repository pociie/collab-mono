import { useMemo } from 'react';
import type { ConfirmDeployInput } from '@/application/workflows/confirm-deploy-mission';
import { useStorageStatusQuery } from '@/application/queries/use-storage-status-query';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';
import type {
  WorkspaceDocumentSnapshotDto,
  WorkspaceGoalSnapshotDto,
  WorkspaceMissionSnapshotDto,
} from '@collab/app-board';

export interface OutputGoalView {
  id: string;
  title: string;
  category: string;
  status: WorkspaceGoalSnapshotDto['status'];
  progress: number;
  assigneeName?: string;
  due?: string;
  agentKind: string | null;
}

export interface OutputReportView {
  id: string;
  missionId: string;
  title: string;
  status: WorkspaceMissionSnapshotDto['status'];
  reportId?: string;
  workAreaLabel: string;
  sourceDocumentId?: string;
  sourceDocumentTitle?: string;
  sourceDocumentCandidateCount: number;
  goals: OutputGoalView[];
  completedGoalCount: number;
  pendingDecisionCount: number;
  progress: number;
}

export interface OutputPublicationStatusView {
  adapterLabel: string;
  ready: boolean;
  loading: boolean;
  errors: string[];
  teamItemCount: number;
  documentItemCount: number;
  guardReasons: string[];
}

export interface OutputPublicationViewModel {
  unloaded: boolean;
  reports: OutputReportView[];
  selectedReport?: OutputReportView;
  selectedReportId?: string;
  publication: OutputPublicationStatusView;
  canConfirm: boolean;
  confirmInput?: ConfirmDeployInput;
}

function goalProgress(goal: WorkspaceGoalSnapshotDto): number {
  if (goal.status === 'fulfilled') return 100;
  if (goal.status === 'rejected') return 0;
  return Math.max(0, Math.min(100, goal.progress));
}

function missionProgress(goals: OutputGoalView[]): number {
  if (goals.length === 0) return 0;
  return Math.round(goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length);
}

function outputGoalView(
  goal: WorkspaceGoalSnapshotDto,
  usersById: Record<string, { displayName: string }>,
): OutputGoalView {
  return {
    id: goal.id,
    title: goal.title,
    category: goal.category ?? 'general',
    status: goal.status,
    progress: goalProgress(goal),
    assigneeName: goal.assigneeId ? usersById[goal.assigneeId]?.displayName : undefined,
    due: goal.due,
    agentKind: goal.suggestedAgentKinds[0] ?? null,
  };
}

function outputReportView(input: {
  mission: WorkspaceMissionSnapshotDto;
  document?: WorkspaceDocumentSnapshotDto;
  usersById: Record<string, { displayName: string }>;
  workAreaLabel: string;
}): OutputReportView {
  const goals = input.mission.goals
    .slice()
    .sort((a, b) => a.order - b.order)
    .map(goal => outputGoalView(goal, input.usersById));
  return {
    id: input.mission.id,
    missionId: input.mission.id,
    title: input.mission.title,
    status: input.mission.status,
    reportId: input.mission.reportId,
    workAreaLabel: input.workAreaLabel,
    sourceDocumentId: input.document?.id,
    sourceDocumentTitle: input.document?.title,
    sourceDocumentCandidateCount: input.document?.candidateCount ?? 0,
    goals,
    completedGoalCount: goals.filter(goal => goal.status === 'fulfilled').length,
    pendingDecisionCount: goals.filter(goal => goal.status === 'decision_pending').length,
    progress: missionProgress(goals),
  };
}

function unique(values: Array<string | undefined>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))));
}

export function useOutputPublicationViewModel(
  selectedReportId?: string,
): OutputPublicationViewModel {
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const storage = useStorageStatusQuery(authority.canManageStorage);
  const revision = useProjectWorkspaceStore(state => state.revision);
  const workspaceSource = useProjectWorkspaceStore(state => state.source);
  const currentUserId = useProjectWorkspaceStore(state => state.currentUserId);
  const activeProjectId = useProjectWorkspaceStore(state => state.activeProjectId);
  const teamsById = useProjectWorkspaceStore(state => state.teamsById);
  const documentsById = useProjectWorkspaceStore(state => state.documentsById);
  const missionIds = useProjectWorkspaceStore(state => state.missionIds);
  const missionsById = useProjectWorkspaceStore(state => state.missionsById);
  const usersById = useProjectWorkspaceStore(state => state.usersById);
  const membershipsByKey = useProjectWorkspaceStore(state => state.teamMembershipsByKey);
  const workAreasById = useProjectWorkspaceStore(state => state.workAreasById);

  return useMemo(() => {
    const reports = missionIds
      .map(id => missionsById[id])
      .filter(
        (mission): mission is WorkspaceMissionSnapshotDto =>
          mission !== undefined &&
          mission.teamId === activeTeamId &&
          mission.projectId === activeProjectId,
      )
      .map(mission =>
        outputReportView({
          mission,
          document: mission.fromDocId ? documentsById[mission.fromDocId] : undefined,
          usersById,
          workAreaLabel: mission.workAreaId
            ? (workAreasById[mission.workAreaId]?.label ?? 'Project')
            : 'Project',
        }),
      )
      .sort(
        (a, b) =>
          Number(Boolean(b.reportId)) - Number(Boolean(a.reportId)) ||
          b.progress - a.progress ||
          a.title.localeCompare(b.title),
      );

    const selectedReport =
      reports.find(report => report.id === selectedReportId) ??
      reports.find(report => report.reportId) ??
      reports[0];

    const status = storage.data;
    const currentAdapter = status?.current ?? workspaceSource ?? undefined;
    const adapterConfigured = currentAdapter
      ? status
        ? status.configured[currentAdapter] === true
        : Boolean(workspaceSource)
      : false;
    const storageErrors = authority.canManageStorage ? (status?.errors ?? []) : [];
    const guardReasons: string[] = [];
    if (!selectedReport?.reportId)
      guardReasons.push('reportId가 있는 mission output이 필요합니다.');
    if (!currentAdapter) guardReasons.push('현재 저장소 adapter가 선택되지 않았습니다.');
    if (currentAdapter && !adapterConfigured) {
      guardReasons.push(`${currentAdapter} adapter가 team/workspace 양쪽에 설정되어야 합니다.`);
    }
    if (storageErrors.length > 0) guardReasons.push('저장소 상태 오류를 먼저 해결해야 합니다.');

    const publication: OutputPublicationStatusView = {
      adapterLabel: currentAdapter ?? 'not configured',
      ready: guardReasons.length === 0,
      loading: authority.canManageStorage && storage.isLoading,
      errors: storageErrors,
      teamItemCount: status?.counts.teams ?? 0,
      documentItemCount: status?.counts.documents ?? 0,
      guardReasons,
    };

    const selectedMission = selectedReport ? missionsById[selectedReport.missionId] : undefined;
    const teamName = teamsById[activeTeamId]?.name ?? activeTeamId;
    const teamMemberIds = Object.values(membershipsByKey)
      .filter(membership => membership.teamId === activeTeamId)
      .map(membership => membership.userId);
    const collaboratorIds = unique(selectedMission?.goals.map(goal => goal.assigneeId) ?? []);
    const reviewerIds = teamMemberIds.filter(userId => !collaboratorIds.includes(userId));
    const confirmInput =
      selectedReport?.reportId && selectedMission
        ? {
            missionId: selectedReport.missionId,
            reportId: selectedReport.reportId,
            title: selectedReport.title,
            confirmedAt: new Date().toISOString(),
            sourceDocumentId: selectedReport.sourceDocumentId,
            sourceDocumentTitle: selectedReport.sourceDocumentTitle,
            teamName,
            assigneeId: collaboratorIds[0],
            collaboratorIds,
            reviewerIds,
            goals: selectedReport.goals.map(goal => ({
              id: goal.id,
              title: goal.title,
              category: goal.category,
              agentKind: goal.agentKind,
              status: goal.status,
              progress: goal.progress,
            })),
            scope: {
              teamId: activeTeamId,
              projectId: activeProjectId,
              userId: currentUserId,
            },
          }
        : undefined;

    return {
      unloaded: revision === 'unloaded',
      reports,
      selectedReport,
      selectedReportId: selectedReport?.id,
      publication,
      canConfirm: Boolean(confirmInput && publication.ready),
      confirmInput,
    };
  }, [
    activeProjectId,
    activeTeamId,
    authority.canManageStorage,
    currentUserId,
    documentsById,
    membershipsByKey,
    missionIds,
    missionsById,
    revision,
    selectedReportId,
    storage.data,
    storage.isLoading,
    teamsById,
    usersById,
    workspaceSource,
    workAreasById,
  ]);
}
