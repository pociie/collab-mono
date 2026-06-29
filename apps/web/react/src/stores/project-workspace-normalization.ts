import type {
  MembershipSnapshotDto,
  ProjectSnapshotDto,
  ProjectWorkspaceSnapshotDto,
  TeamSnapshotDto,
  UserSnapshotDto,
  WorkAreaSnapshotDto,
  WorkspaceDocumentSnapshotDto,
  WorkspaceMissionSnapshotDto,
} from '@collab/workspace-contracts';

export interface NormalizedProjectWorkspace {
  usersById: Record<string, UserSnapshotDto>;
  teamsById: Record<string, TeamSnapshotDto>;
  /** Key format: `${teamId}:${userId}` */
  teamMembershipsByKey: Record<string, MembershipSnapshotDto>;
  projectsById: Record<string, ProjectSnapshotDto>;
  documentsById: Record<string, WorkspaceDocumentSnapshotDto>;
  documentIds: string[];
  missionsById: Record<string, WorkspaceMissionSnapshotDto>;
  missionIds: string[];
  workAreasById: Record<string, WorkAreaSnapshotDto>;
  workAreaIds: string[];
}

interface SnapshotSelectionInput {
  snapshot: ProjectWorkspaceSnapshotDto;
  normalized: NormalizedProjectWorkspace;
  currentActiveDocumentId?: string;
  currentSelectedMissionId?: string;
}

interface ResolvedSnapshotSelection {
  activeTeamId: string;
  activeProjectId: string;
  activeDocumentId?: string;
  selectedMissionId?: string;
}

function toRecord<T extends object>(
  items: T[],
  keyOf: (item: T) => string,
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) out[keyOf(item)] = item;
  return out;
}

function membershipKey(m: MembershipSnapshotDto): string {
  return `${m.teamId}:${m.userId}`;
}

export function normalizeProjectWorkspaceSnapshot(
  snapshot: ProjectWorkspaceSnapshotDto,
): NormalizedProjectWorkspace {
  return {
    usersById: toRecord(snapshot.users, u => u.userId),
    teamsById: toRecord(snapshot.teams, t => t.teamId),
    teamMembershipsByKey: toRecord(snapshot.memberships, membershipKey),
    projectsById: toRecord(snapshot.projects, p => p.projectId),
    documentsById: toRecord(snapshot.documents, d => d.id),
    documentIds: snapshot.documents.map(d => d.id),
    missionsById: toRecord(snapshot.missions, m => m.id),
    missionIds: snapshot.missions.map(m => m.id),
    workAreasById: toRecord(snapshot.workAreas, w => w.workAreaId),
    workAreaIds: snapshot.workAreas.map(w => w.workAreaId),
  };
}

export function firstValidProject(
  teamId: string,
  projectsById: Record<string, ProjectSnapshotDto>,
): string {
  const match = Object.values(projectsById).find(
    p => p.teamId === teamId && p.status === 'active',
  );
  return match?.projectId ?? '';
}

/**
 * Intersection of project's activeWorkAreaIds and user's assignedWorkAreaIds.
 * Falls back to the project's full active set when assigned is empty.
 */
export function computeEffectiveWorkAreaIds(
  project: ProjectSnapshotDto | undefined,
  assignedWorkAreaIds: string[],
): string[] {
  if (!project) return assignedWorkAreaIds;
  const active = project.activeWorkAreaIds;
  if (assignedWorkAreaIds.length === 0) return active;
  return active.filter(id => assignedWorkAreaIds.includes(id));
}

export function resolveSnapshotSelection({
  snapshot,
  normalized,
  currentActiveDocumentId,
  currentSelectedMissionId,
}: SnapshotSelectionInput): ResolvedSnapshotSelection {
  const {
    teamsById,
    projectsById,
    documentsById,
    documentIds,
    missionsById,
  } = normalized;
  const { activeTeamId, activeProjectId } = snapshot.personalContext;

  const validTeam = teamsById[activeTeamId] !== undefined;
  const resolvedTeamId = validTeam ? activeTeamId : Object.keys(teamsById)[0] ?? '';

  const candidateProjectId = validTeam ? activeProjectId : '';
  const validProject =
    candidateProjectId !== '' &&
    projectsById[candidateProjectId]?.teamId === resolvedTeamId &&
    projectsById[candidateProjectId]?.status === 'active';
  const resolvedProjectId = validProject
    ? candidateProjectId
    : firstValidProject(resolvedTeamId, projectsById);

  const resolvedActiveDocId =
    snapshot.activeDocumentId ??
    (currentActiveDocumentId && documentsById[currentActiveDocumentId]
      ? currentActiveDocumentId
      : documentIds[0]);

  const resolvedMissionId =
    currentSelectedMissionId && missionsById[currentSelectedMissionId]
      ? currentSelectedMissionId
      : undefined;

  return {
    activeTeamId: resolvedTeamId,
    activeProjectId: resolvedProjectId,
    activeDocumentId: resolvedActiveDocId,
    selectedMissionId: resolvedMissionId,
  };
}
