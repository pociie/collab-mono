import type { GetGoalWorkspace } from '../ports/inbound/get-goal-workspace.js';
import type { GoalWorkspaceReader } from '../ports/outbound/goal-workspace-reader.js';
import { assembleGoalWorkspace } from '../../domain/goal-workspace/goal-workspace-policy.js';

export const createGetGoalWorkspaceUseCase = (
  reader: GoalWorkspaceReader,
): GetGoalWorkspace => ({
  execute({ missionId, goalId, outputsByStepId }) {
    const seed = reader.readGoalSeed(goalId, missionId);
    const executionHistory = reader.readExecutionHistory(goalId, outputsByStepId);

    return assembleGoalWorkspace(seed, executionHistory);
  },
});
