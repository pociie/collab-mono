export interface WorkspaceContextUserDto {
  userId: string;
  displayName: string;
}

export interface WorkspaceContextTeamDto {
  teamId: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  status: 'active' | 'archived';
}

export type WorkspaceContextMembershipRole = 'owner' | 'member' | 'observer';

export interface WorkspaceContextMembershipDto {
  teamId: string;
  userId: string;
  role: WorkspaceContextMembershipRole;
}

export interface WorkspaceContextProjectDto {
  projectId: string;
  teamId: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  activeWorkAreaIds: string[];
}

export interface WorkspaceContextWorkAreaDto {
  workAreaId: string;
  label: string;
  color?: string;
  description?: string;
  order?: number;
}

export interface WorkspaceContextPersonalDto {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  slotPluginMap: Record<string, string[]>;
}

export interface WorkspaceContextDto {
  users: WorkspaceContextUserDto[];
  teams: WorkspaceContextTeamDto[];
  memberships: WorkspaceContextMembershipDto[];
  projects: WorkspaceContextProjectDto[];
  workAreas: WorkspaceContextWorkAreaDto[];
  personalContext: WorkspaceContextPersonalDto;
}

export interface TeamStoreMembership {
  teamId: string;
  userId: string;
  role: WorkspaceContextMembershipRole;
}
