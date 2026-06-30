export type TeamMemberDashboardView = {
  userId: string;
  displayName: string;
  title?: string;
  role: 'owner' | 'member' | 'observer';
  activeMissionCount: number;
  completedMissionCount: number;
};

export type ProjectDashboardView = {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  repositoryCount: number;
  activeAgentCount: number;
  activeWorkAreaCount: number;
};

export type TeamDashboardView = {
  teamId: string;
  members: TeamMemberDashboardView[];
  projects: ProjectDashboardView[];
};

export interface TeamDashboardReader {
  read(teamId: string): Promise<TeamDashboardView>;
}
