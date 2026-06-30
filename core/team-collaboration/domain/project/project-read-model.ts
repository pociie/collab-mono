export interface ProjectSummaryDto {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  repositoryCount: number;
  activeAgentCount: number;
  activeWorkAreaCount: number;
}

export type ProjectDashboardView = ProjectSummaryDto;

export interface TeamStoreProject {
  projectId: string;
  teamId: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  activeWorkAreaIds: string[];
}
