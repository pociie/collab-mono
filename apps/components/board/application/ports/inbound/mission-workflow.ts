import type { GoalStatusDto } from '../../../read-model.js';
import type { WriteMissionDeployRecordInput } from '@collab/feature-workspace-model/inbound';

export type { WriteMissionDeployRecordInput } from '@collab/feature-workspace-model/inbound';

export interface AssignMissionInput {
  readonly goalId: string;
  readonly assigneeId: string;
}

export interface UnassignMissionInput {
  readonly goalId: string;
}

export interface UpdateMissionGoalInput {
  readonly goalId: string;
  readonly status?: GoalStatusDto;
  readonly progress?: number;
}

export interface ExtractMissionsInput {
  readonly documentId: string;
  readonly sourceAnchorIds: string[];
}

export interface SetMissionActiveInput {
  readonly missionId: string;
  readonly documentId?: string;
}

export interface AssignMission {
  conduct(input: AssignMissionInput): Promise<void>;
}

export interface UnassignMission {
  conduct(input: UnassignMissionInput): Promise<void>;
}

export interface UpdateMissionGoal {
  conduct(input: UpdateMissionGoalInput): Promise<void>;
}

export interface ExtractMissions {
  conduct(input: ExtractMissionsInput): Promise<void>;
}

export interface SetMissionActive {
  conduct(input: SetMissionActiveInput): Promise<void>;
}

export interface ConfirmMissionDeploy {
  conduct(input: WriteMissionDeployRecordInput): Promise<void>;
}
