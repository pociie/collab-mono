export type WorkspaceExecutionStatus =
  | 'planned'
  | 'executing'
  | 'decision_pending'
  | 'completed';

export interface MissionSummary {
  id: string;
  title: string;
  status: WorkspaceExecutionStatus;
  progressLabel: string;
  dueDate: string | undefined;
}

export interface GoalItem {
  id: string;
  title: string;
  status: string;
  order: number;
}

export interface WorkflowStepItem {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  agentId: string | undefined;
}

export interface AgentSummary {
  id: string;
  displayName: string;
  role: string;
  isRunning: boolean;
  currentStepId: string | undefined;
}

export interface OutputItem {
  id: string;
  type: string;
  title: string;
  previewText: string | undefined;
}

export interface WorkspaceExecutionDto {
  revision: string;
  mission: MissionSummary;
  goals: GoalItem[];
  workflowSteps: WorkflowStepItem[];
  activeAgents: AgentSummary[];
  outputs: OutputItem[];
  pendingDecisionCount: number;
  blockingDecisionCount: number;
}
