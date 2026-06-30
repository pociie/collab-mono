import type { GetMissionGoalsWorkspace } from '../ports/inbound/get-mission-goals-workspace.js';
import type { GoalWorkspaceReader } from '../ports/outbound/goal-workspace-reader.js';
import { createGetGoalWorkspaceUseCase } from './get-goal-workspace-use-case.js';

export const createGetMissionGoalsWorkspaceUseCase = (
  reader: GoalWorkspaceReader,
): GetMissionGoalsWorkspace => ({
  execute({ missionId, outputsByStepId }) {
    const getWorkspace = createGetGoalWorkspaceUseCase(reader);
    const goalIds      = reader.readOrderedGoalIds(missionId);
    const goals        = goalIds.map((goalId) =>
      getWorkspace.execute({ missionId, goalId, outputsByStepId })
    );
    return {
      missionId,
      goals,
      goalsById: Object.fromEntries(goals.map((goal) => [goal.id, goal])),
    };
  },
});
