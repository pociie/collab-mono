import type { GetGoalWorkspace } from '../ports/inbound/get-goal-workspace.js';
import type { GoalWorkspaceReader } from '../ports/outbound/goal-workspace-reader.js';
import type { GoalOutput, GoalWorkspace } from '../../domain/goal-workspace.js';
import {
  resolveGoalStatus,
  summarizeGoalWorkspace,
} from '../../domain/goal-workspace-policy.js';

export const createGetGoalWorkspaceUseCase = (
  reader: GoalWorkspaceReader,
): GetGoalWorkspace => ({
  execute({ missionId, goalId, outputsByStepId }) {
    const seed             = reader.readGoalSeed(goalId, missionId);
    const executionHistory = reader.readExecutionHistory(goalId, outputsByStepId);

    const outputs: GoalOutput[] = executionHistory?.steps.flatMap((step) =>
      step.outputs.map((output) => ({
        ...output,
        workflowId: executionHistory.id,
        stepId: step.id,
      }))
    ) ?? [];

    const pendingDecisions = executionHistory?.pendingDecisions ?? [];
    const summary = summarizeGoalWorkspace(executionHistory, outputs);
    const status  = resolveGoalStatus(executionHistory);

    return {
      ...seed,
      status,
      progress: summary.workflowStepCount === 0
        ? 0
        : Math.round((summary.completedStepCount / summary.workflowStepCount) * 100),
      executionHistory,
      outputs,
      pendingDecisions,
      summary,
    } satisfies GoalWorkspace;
  },
});
