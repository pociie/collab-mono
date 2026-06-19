export type { PromptTemplate } from './prompt-template.js';

export type GoalWorkflowRef = {
  workflowId: string;
  primaryAgent: string;
  trigger: 'onGoalStart' | 'afterGoal' | 'manual' | 'onDependencyResolved';
  dependsOn?: string[];
  promptTemplateId?: string;
  status?: 'planned' | 'running' | 'waiting' | 'waiting_feedback' | 'done' | 'rejected';
};

export type WorkflowStep = {
  id: string;
  agent: string;
  status: 'planned' | 'running' | 'done' | 'waiting_feedback' | 'rejected';
  promptTemplateId?: string;
  adjustmentRequestId?: string;
};

export type AgentWorkflow = {
  id: string;
  goalId: string;
  missionId: string;
  status: 'planned' | 'running' | 'waiting_feedback' | 'done' | 'rejected';
  primaryAgent: string;
  steps: WorkflowStep[];
};
