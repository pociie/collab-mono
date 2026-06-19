import type { GoalWorkspace } from '../../../domain/goal-workspace.js';
import type { WorkflowOutput } from '../../../domain/workflow-output.js';

export interface GetGoalWorkspace {
  execute(input: {
    missionId: string;
    goalId: string;
    outputsByStepId?: Record<string, WorkflowOutput[]>;
  }): GoalWorkspace;
}
