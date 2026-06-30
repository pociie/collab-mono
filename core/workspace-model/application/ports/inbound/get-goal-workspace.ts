import type { GoalWorkspace } from '../../../domain/goal-workspace/goal-workspace.js';
import type { WorkflowOutput } from '../../../domain/workflow/workflow-output.js';

export interface GetGoalWorkspace {
  execute(input: {
    missionId: string;
    goalId: string;
    outputsByStepId?: Record<string, WorkflowOutput[]>;
  }): GoalWorkspace;
}
