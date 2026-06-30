import type {
  GoalWorkspace,
  MissionGoalsWorkspace,
} from '../../read-model.js';
import {
  createGoalWorkspace as createGoalWorkspaceReadModelInternal,
  createMissionGoalsWorkspace as createMissionGoalsReadModelInternal,
} from '../../adapters/outbound/engine/project-goal-workspace.js';
import type {
  WorkspacePreparedGraph,
} from '../workspace/workspace-runtime-state.js';

export type GoalWorkspaceFeedbackReader = {
  getFeedback(adjustmentRequestId: string): Array<{
    responderId: string;
    response:
      | { kind: 'option_selected'; optionId: string }
      | { kind: 'form_submitted'; answers: Record<string, string> };
    recordedAt: Date;
  }>;
};

export type CreateGoalWorkspaceReadModelInput = {
  prepared: WorkspacePreparedGraph;
  missionId: string;
  goalId: string;
  outputsByStepId?: Record<string, unknown[]>;
  sessionStore?: GoalWorkspaceFeedbackReader;
  cache?: GoalWorkspaceFeedbackReader;
};

export type CreateMissionGoalsReadModelInput = {
  prepared: WorkspacePreparedGraph;
  missionId: string;
  outputsByStepId?: Record<string, unknown[]>;
  sessionStore?: GoalWorkspaceFeedbackReader;
  cache?: GoalWorkspaceFeedbackReader;
};

export function createGoalWorkspaceReadModel(
  input: CreateGoalWorkspaceReadModelInput,
): GoalWorkspace {
  return createGoalWorkspaceReadModelInternal(input as never);
}

export function createMissionGoalsReadModel(
  input: CreateMissionGoalsReadModelInput,
): MissionGoalsWorkspace {
  return createMissionGoalsReadModelInternal(input as never);
}
