import type { GoalWorkspaceSeed } from '../../../domain/goal-workspace.js';
import type { GoalWorkflowExecution } from '../../../domain/workflow-execution.js';
import type { WorkflowOutput } from '../../../domain/workflow-output.js';

export interface GoalWorkspaceReader {
  readGoalSeed(goalId: string, missionId: string): GoalWorkspaceSeed;
  readExecutionHistory(
    goalId: string,
    outputsByStepId?: Record<string, WorkflowOutput[]>,
  ): GoalWorkflowExecution | undefined;
  readOrderedGoalIds(missionId: string): string[];
}
