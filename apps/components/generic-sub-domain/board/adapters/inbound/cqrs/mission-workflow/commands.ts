import type { GoalStatusDto } from '@collab/app-board';
import type { WriteMissionDeployRecordInput } from '@collab/feature-workspace-model/inbound';

export class AssignMissionCommand {
  constructor(readonly input: { goalId: string; assigneeId: string }) {}
}

export class UnassignMissionCommand {
  constructor(readonly input: { goalId: string }) {}
}

export class UpdateMissionGoalCommand {
  constructor(readonly input: { goalId: string; status?: GoalStatusDto; progress?: number }) {}
}

export class ExtractMissionsCommand {
  constructor(
    readonly input: {
      documentId: string;
      teamId: string;
      projectId: string;
      sourceAnchorIds: string[];
    },
  ) {}
}

export class SetMissionActiveCommand {
  constructor(readonly input: { missionId: string; documentId?: string }) {}
}

export class ConfirmMissionDeployCommand {
  constructor(readonly input: WriteMissionDeployRecordInput) {}
}
