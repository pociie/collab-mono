import type {
  GoalWorkspace,
  MissionGoalsWorkspace,
} from '@collab/feature-workspace-model/read-model';
import type { MissionWorkspaceSummaryDto } from '../../../read-model.js';

export interface ReadGoalWorkspaceInput {
  readonly missionId: string;
  readonly goalId: string;
}

export interface ReadGoalWorkspace {
  conduct(input: ReadGoalWorkspaceInput): Promise<GoalWorkspace>;
}

export interface ReadMissionGoalsWorkspaceInput {
  readonly missionId: string;
}

export interface ReadMissionGoalsWorkspace {
  conduct(input: ReadMissionGoalsWorkspaceInput): Promise<MissionGoalsWorkspace>;
}

export interface ReadMissionSummary {
  conduct(input: ReadMissionGoalsWorkspaceInput): Promise<MissionWorkspaceSummaryDto>;
}
