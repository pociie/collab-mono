import type {
  ProjectDashboardView,
  ProjectSummaryDto,
  TeamStoreProject,
} from '../project/project-read-model.js';
import type {
  TeamStoreMembership,
  WorkspaceContextDto,
  WorkspaceContextMembershipRole,
} from '../workspace-context/workspace-context-read-model.js';
import type {
  WorkAreaDto,
  WorkAreaCatalogDto,
} from '../work-area/work-area-read-model.js';

export type MemberRoleDtoValue = 'owner' | 'member' | 'observer';

export type TeamPresenceView = 'online' | 'away' | 'offline';

export interface TeamMemberSummaryDto {
  userId: string;
  displayName: string;
  title?: string;
  role: MemberRoleDtoValue;
  activeMissionCount: number;
  completedMissionCount: number;
  initials?: string;
  color?: string;
  assignedDays?: number;
  capacityDays?: number;
}

export type TeamMemberDashboardView = {
  userId: string;
  displayName: string;
  title?: string;
  role: MemberRoleDtoValue;
  activeMissionCount: number;
  completedMissionCount: number;
};

export type TeamDashboardView = {
  teamId: string;
  members: TeamMemberDashboardView[];
  projects: ProjectDashboardView[];
};

export interface TeamDashboardReader {
  read(teamId: string): Promise<TeamDashboardView>;
}

export interface TeamDashboardSummaryDto {
  teamId: string;
  members: TeamMemberSummaryDto[];
  projects: ProjectSummaryDto[];
}

export type TeamPresenceDto = TeamPresenceView;

export interface TeamNavigationItemDto {
  id: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  role: string;
}

export interface TeamNavigationMemberDto {
  userId: string;
  displayName: string;
  initials: string;
  color: string;
  presence: TeamPresenceDto;
}

export interface TeamNavigationDto {
  activeTeamId: string;
  teams: TeamNavigationItemDto[];
  members: TeamNavigationMemberDto[];
}

export type TeamNavigationItemView = TeamNavigationItemDto;
export type TeamNavigationMemberView = TeamNavigationMemberDto;
export type TeamNavigationView = TeamNavigationDto;

export interface TeamNavigationReader {
  read(activeTeamId?: string): Promise<TeamNavigationView>;
}

export interface TeamStoreMember extends TeamMemberSummaryDto {
  initials: string;
  color: string;
  presence: TeamPresenceDto;
}

export interface TeamStoreRecord {
  id: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  role: string;
  members: TeamStoreMember[];
  projects: ProjectSummaryDto[];
  workAreas: WorkAreaDto[];
  rawProjects?: TeamStoreProject[];
  rawMemberships?: TeamStoreMembership[];
}

export function projectTeamNavigation(
  teams: readonly TeamStoreRecord[],
  requestedTeamId?: string,
): TeamNavigationDto {
  const activeTeam =
    teams.find(team => team.id === requestedTeamId) ?? teams[0];

  if (!activeTeam) {
    return { activeTeamId: '', teams: [], members: [] };
  }

  return {
    activeTeamId: activeTeam.id,
    teams: teams.map(team => ({
      id: team.id,
      name: team.name,
      short: team.short,
      accent: team.accent,
      language: team.language,
      role: team.role,
    })),
    members: activeTeam.members.map(member => ({
      userId: member.userId,
      displayName: member.displayName,
      initials: member.initials,
      color: member.color,
      presence: member.presence,
    })),
  };
}

export function projectTeamWorkAreaCatalog(
  teams: readonly TeamStoreRecord[],
  teamId: string,
): WorkAreaCatalogDto | undefined {
  const team = teams.find(candidate => candidate.id === teamId);
  if (!team) return undefined;
  return { teamId, workAreas: team.workAreas };
}

export function projectTeamDashboard(
  teams: readonly TeamStoreRecord[],
  teamId: string,
): TeamDashboardSummaryDto | undefined {
  const team = teams.find(candidate => candidate.id === teamId);
  if (!team) return undefined;

  return {
    teamId: team.id,
    members: team.members.map(({ presence: _presence, ...member }) => ({
      ...member,
      assignedDays: member.assignedDays ?? member.activeMissionCount * 1.25,
      capacityDays: member.capacityDays ?? 5,
    })),
    projects: team.projects.map(project => ({ ...project })),
  };
}

export function projectTeamWorkspaceContext(
  teams: readonly TeamStoreRecord[],
  teamId: string,
  userId: string,
): WorkspaceContextDto | undefined {
  const team = teams.find(candidate => candidate.id === teamId);
  if (!team) return undefined;

  const users = team.members.map(member => ({
    userId: member.userId,
    displayName: member.displayName,
  }));

  const projectedTeams = [{
    teamId: team.id,
    name: team.name,
    short: team.short,
    accent: team.accent,
    language: team.language,
    status: 'active' as const,
  }];

  const memberships = (team.rawMemberships ?? []).map(membership => ({
    teamId: membership.teamId,
    userId: membership.userId,
    role: (membership.role ?? 'member') as WorkspaceContextMembershipRole,
  }));

  const projects = (team.rawProjects ?? []).map(project => ({
    projectId: project.projectId,
    teamId: project.teamId,
    name: project.name,
    description: project.description,
    color: project.color,
    status: project.status,
    activeWorkAreaIds: project.activeWorkAreaIds,
  }));

  const workAreas = team.workAreas.map(workArea => ({
    workAreaId: workArea.workAreaId,
    label: workArea.label,
    color: workArea.color,
    description: workArea.description,
    order: workArea.order,
  }));

  const firstProject = (team.rawProjects ?? [])[0];
  const membership = (team.rawMemberships ?? []).find(
    candidate => candidate.userId === userId,
  );

  return {
    users,
    teams: projectedTeams,
    memberships,
    projects,
    workAreas,
    personalContext: {
      userId,
      activeTeamId: teamId,
      activeProjectId: firstProject?.projectId ?? '',
      assignedWorkAreaIds: [],
      role: membership?.role,
      slotPluginMap: {},
    },
  };
}
