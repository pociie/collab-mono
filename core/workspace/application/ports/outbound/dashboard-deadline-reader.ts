export interface DashboardDeadlineMissionView {
  id: string;
  title: string;
  due: string;
  suggestedAgentKinds: string[];
  assigneeInitials?: string;
  assigneeColor?: string;
  fromDoc?: string;
}

export interface WorkspaceDashboardDeadlineView {
  teamId: string;
  missions: DashboardDeadlineMissionView[];
}

export interface WorkspaceDashboardDeadlineReader {
  read(teamId: string): Promise<WorkspaceDashboardDeadlineView>;
}
