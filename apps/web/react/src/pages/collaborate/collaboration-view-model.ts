import { useMemo } from 'react';
import type {
  MembershipSnapshotDto,
  ProjectSnapshotDto,
  TeamSnapshotDto,
  UserSnapshotDto,
  WorkAreaSnapshotDto,
  WorkspaceDocumentSnapshotDto,
  WorkspaceMissionSnapshotDto,
} from '@collab/app-workspace-api';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';

export type CollaborationRoomStatus = 'ready' | 'preparing' | 'blocked';

export interface CollaborationParticipantView {
  id: string;
  name: string;
  role: string;
  status: CollaborationParticipantStatus;
}

type CollaborationParticipantStatus = 'ready' | 'invited';

export interface CollaborationDocumentView {
  id: string;
  title: string;
  source: WorkspaceDocumentSnapshotDto['source'];
  active: boolean;
  dueDate: string;
  workAreaLabel: string;
  candidateCount: number;
  linkedMissionCount: number;
}

export interface CollaborationMissionView {
  id: string;
  title: string;
  status: WorkspaceMissionSnapshotDto['status'];
  goalCount: number;
  completedGoalCount: number;
  sourceDocumentTitle?: string;
}

export interface CollaborationRoomView {
  id: string;
  title: string;
  topic: string;
  workAreaLabel: string;
  workAreaColor?: string;
  projectName: string;
  hostTeamName: string;
  status: CollaborationRoomStatus;
  readiness: number;
  documentCount: number;
  missionCount: number;
  participantCount: number;
  agendas: string[];
  documents: CollaborationDocumentView[];
  missions: CollaborationMissionView[];
  participants: CollaborationParticipantView[];
}

export interface CollaborationSetupViewModel {
  unloaded: boolean;
  revision: string;
  activeProject?: ProjectSnapshotDto;
  activeTeam?: TeamSnapshotDto;
  rooms: CollaborationRoomView[];
  selectedRoom?: CollaborationRoomView;
  documents: CollaborationDocumentView[];
  participants: CollaborationParticipantView[];
}

function participantStatusFor(role: MembershipSnapshotDto['role']): CollaborationParticipantStatus {
  return role === 'observer' ? 'invited' : 'ready';
}

function membershipRoleLabel(role: MembershipSnapshotDto['role']): string {
  if (role === 'owner') return 'Owner';
  if (role === 'observer') return 'Observer';
  return 'Member';
}

function toParticipantViews(
  activeTeamId: string,
  memberships: Record<string, MembershipSnapshotDto>,
  users: Record<string, UserSnapshotDto>,
): CollaborationParticipantView[] {
  return Object.values(memberships)
    .filter(membership => membership.teamId === activeTeamId)
    .map(membership => ({
      id: membership.userId,
      name: users[membership.userId]?.displayName ?? membership.userId,
      role: membershipRoleLabel(membership.role),
      status: participantStatusFor(membership.role),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function buildDocumentView(
  document: WorkspaceDocumentSnapshotDto,
  workAreasById: Record<string, WorkAreaSnapshotDto>,
  missions: WorkspaceMissionSnapshotDto[],
): CollaborationDocumentView {
  const linkedMissionCount = missions.filter(
    mission =>
      mission.fromDocId === document.id ||
      mission.goals.some(goal => goal.fromDocId === document.id),
  ).length;

  return {
    id: document.id,
    title: document.title,
    source: document.source,
    active: document.active,
    dueDate: document.dueDate,
    workAreaLabel: workAreasById[document.workAreaId]?.label ?? 'Unassigned',
    candidateCount: document.candidateCount,
    linkedMissionCount,
  };
}

function buildMissionView(
  mission: WorkspaceMissionSnapshotDto,
  documentsById: Record<string, WorkspaceDocumentSnapshotDto>,
): CollaborationMissionView {
  const completedGoalCount = mission.goals.filter(goal => goal.status === 'fulfilled').length;

  return {
    id: mission.id,
    title: mission.title,
    status: mission.status,
    goalCount: mission.goals.length,
    completedGoalCount,
    sourceDocumentTitle: mission.fromDocId ? documentsById[mission.fromDocId]?.title : undefined,
  };
}

function readinessFor(input: {
  documentCount: number;
  missionCount: number;
  participantCount: number;
  activeDocumentCount: number;
}): number {
  const docScore = input.documentCount > 0 ? 30 : 0;
  const activeDocScore = input.activeDocumentCount > 0 ? 20 : 0;
  const missionScore = input.missionCount > 0 ? 30 : 0;
  const participantScore = input.participantCount > 1 ? 20 : input.participantCount > 0 ? 10 : 0;
  return Math.min(100, docScore + activeDocScore + missionScore + participantScore);
}

function statusFor(readiness: number, documentCount: number): CollaborationRoomStatus {
  if (documentCount === 0) return 'blocked';
  if (readiness >= 80) return 'ready';
  return 'preparing';
}

function agendaFrom(
  documents: CollaborationDocumentView[],
  missions: CollaborationMissionView[],
): string[] {
  const missionItems = missions.slice(0, 3).map(mission => mission.title);
  const documentItems = documents
    .filter(document => document.candidateCount > 0)
    .slice(0, Math.max(0, 3 - missionItems.length))
    .map(document => `${document.title} 후보 ${document.candidateCount}건 정렬`);
  const agenda = [...missionItems, ...documentItems];
  return agenda.length > 0 ? agenda : ['워크스페이스 문서와 미션 컨텍스트 확인'];
}

function roomForArea(input: {
  areaId: string;
  activeProject: ProjectSnapshotDto;
  activeTeam?: TeamSnapshotDto;
  workAreasById: Record<string, WorkAreaSnapshotDto>;
  documents: WorkspaceDocumentSnapshotDto[];
  missions: WorkspaceMissionSnapshotDto[];
  documentsById: Record<string, WorkspaceDocumentSnapshotDto>;
  participants: CollaborationParticipantView[];
}): CollaborationRoomView {
  const area = input.workAreasById[input.areaId];
  const areaLabel = area?.label ?? 'Project';
  const areaDocuments = input.documents.filter(document => document.workAreaId === input.areaId);
  const areaDocumentIds = new Set(areaDocuments.map(document => document.id));
  const areaMissions = input.missions.filter(
    mission =>
      mission.workAreaId === input.areaId ||
      (mission.fromDocId !== undefined && areaDocumentIds.has(mission.fromDocId)),
  );
  const documents = areaDocuments.map(document =>
    buildDocumentView(document, input.workAreasById, input.missions),
  );
  const missions = areaMissions.map(mission => buildMissionView(mission, input.documentsById));
  const readiness = readinessFor({
    documentCount: documents.length,
    missionCount: missions.length,
    participantCount: input.participants.length,
    activeDocumentCount: documents.filter(document => document.active).length,
  });

  return {
    id: `derived:${input.activeProject.projectId}:${input.areaId}`,
    title: `${areaLabel} 협업 회의실`,
    topic:
      input.activeProject.description ||
      `${areaLabel} 범위의 문서, 미션, 담당자를 회의 전에 정렬합니다.`,
    workAreaLabel: areaLabel,
    workAreaColor: area?.color ?? input.activeProject.color,
    projectName: input.activeProject.name,
    hostTeamName: input.activeTeam?.name ?? input.activeProject.teamId,
    status: statusFor(readiness, documents.length),
    readiness,
    documentCount: documents.length,
    missionCount: missions.length,
    participantCount: input.participants.length,
    agendas: agendaFrom(documents, missions),
    documents,
    missions,
    participants: input.participants,
  };
}

export function useCollaborationSetupViewModel(
  selectedRoomId?: string,
): CollaborationSetupViewModel {
  const revision = useProjectWorkspaceStore(state => state.revision);
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(state => state.activeProjectId);
  const teamsById = useProjectWorkspaceStore(state => state.teamsById);
  const projectsById = useProjectWorkspaceStore(state => state.projectsById);
  const workAreasById = useProjectWorkspaceStore(state => state.workAreasById);
  const documentsById = useProjectWorkspaceStore(state => state.documentsById);
  const documentIds = useProjectWorkspaceStore(state => state.documentIds);
  const missionsById = useProjectWorkspaceStore(state => state.missionsById);
  const missionIds = useProjectWorkspaceStore(state => state.missionIds);
  const membershipsByKey = useProjectWorkspaceStore(state => state.teamMembershipsByKey);
  const usersById = useProjectWorkspaceStore(state => state.usersById);

  return useMemo(() => {
    const activeProject = projectsById[activeProjectId];
    const activeTeam = teamsById[activeTeamId];
    const participants = toParticipantViews(activeTeamId, membershipsByKey, usersById);
    const documents = documentIds
      .map(id => documentsById[id])
      .filter(
        (document): document is WorkspaceDocumentSnapshotDto =>
          document !== undefined &&
          document.teamId === activeTeamId &&
          document.projectId === activeProjectId,
      );
    const missions = missionIds
      .map(id => missionsById[id])
      .filter(
        (mission): mission is WorkspaceMissionSnapshotDto =>
          mission !== undefined &&
          mission.teamId === activeTeamId &&
          mission.projectId === activeProjectId,
      );
    const documentViews = documents.map(document =>
      buildDocumentView(document, workAreasById, missions),
    );

    if (!activeProject) {
      return {
        unloaded: revision === 'unloaded',
        revision,
        activeProject,
        activeTeam,
        rooms: [],
        selectedRoom: undefined,
        documents: documentViews,
        participants,
      };
    }

    const areaIds =
      activeProject.activeWorkAreaIds.length > 0
        ? activeProject.activeWorkAreaIds
        : ([
            ...new Set([
              ...documents.map(document => document.workAreaId),
              ...missions.map(mission => mission.workAreaId).filter(Boolean),
            ]),
          ] as string[]);
    const resolvedAreaIds = areaIds.length > 0 ? areaIds : ['project'];
    const rooms = resolvedAreaIds.map(areaId =>
      roomForArea({
        areaId,
        activeProject,
        activeTeam,
        workAreasById,
        documents,
        missions,
        documentsById,
        participants,
      }),
    );
    const selectedRoom = rooms.find(room => room.id === selectedRoomId) ?? rooms[0];

    return {
      unloaded: revision === 'unloaded',
      revision,
      activeProject,
      activeTeam,
      rooms,
      selectedRoom,
      documents: documentViews,
      participants,
    };
  }, [
    activeProjectId,
    activeTeamId,
    documentsById,
    documentIds,
    membershipsByKey,
    missionIds,
    missionsById,
    projectsById,
    revision,
    selectedRoomId,
    teamsById,
    usersById,
    workAreasById,
  ]);
}
