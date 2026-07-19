import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  UPDATE_WORKSPACE_MISSION_STATUS,
  WRITE_WORKSPACE_EXTRACTION_RECORD,
  WRITE_WORKSPACE_MISSION_DEPLOY_RECORD,
  type UpdateWorkspaceMissionStatus,
  type WriteWorkspaceExtractionRecord,
  type WriteWorkspaceMissionDeployRecord,
} from '../../../../composition/workspace-storage/workspace-storage.tokens.js';
import {
  WORKSPACE_MISSION_OVERLAY,
  type WorkspaceMissionOverlay,
} from '../../../../composition/runtime/workspace-runtime.tokens.js';
import {
  AssignMissionCommand,
  ConfirmMissionDeployCommand,
  ExtractMissionsCommand,
  SetMissionActiveCommand,
  UnassignMissionCommand,
  UpdateMissionGoalCommand,
} from './commands.js';

@CommandHandler(AssignMissionCommand)
export class AssignMissionHandler implements ICommandHandler<AssignMissionCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(command: AssignMissionCommand) {
    this.missionOverlay.assign(command.input.goalId, command.input.assigneeId);
    return { ok: true };
  }
}

@CommandHandler(UnassignMissionCommand)
export class UnassignMissionHandler implements ICommandHandler<UnassignMissionCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(command: UnassignMissionCommand) {
    this.missionOverlay.unassign(command.input.goalId);
    return { ok: true };
  }
}

@CommandHandler(UpdateMissionGoalCommand)
export class UpdateMissionGoalHandler implements ICommandHandler<UpdateMissionGoalCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
  ) {}
  async execute(command: UpdateMissionGoalCommand) {
    if (command.input.status !== undefined || command.input.progress !== undefined) {
      this.missionOverlay.updateGoal(command.input.goalId, {
        status: command.input.status,
        progress: command.input.progress,
      });
    }
    return { ok: true };
  }
}

@CommandHandler(ExtractMissionsCommand)
export class ExtractMissionsHandler implements ICommandHandler<ExtractMissionsCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
    @Inject(WRITE_WORKSPACE_EXTRACTION_RECORD)
    private readonly writeExtractionRecord: WriteWorkspaceExtractionRecord,
  ) {}
  async execute(command: ExtractMissionsCommand) {
    const novel = this.missionOverlay.recordExtraction(
      command.input.documentId,
      command.input.sourceAnchorIds,
    );
    const skipped = command.input.sourceAnchorIds.filter(id => !novel.includes(id));
    if (novel.length > 0) {
      void this.writeExtractionRecord
        .conduct({
          documentId: command.input.documentId,
          extractedAnchorIds: novel,
        })
        .catch(err => console.warn('[extractMissions] 저장 실패:', err));
    }
    return { ok: true, extracted: novel, skipped };
  }
}

@CommandHandler(SetMissionActiveCommand)
export class SetMissionActiveHandler implements ICommandHandler<SetMissionActiveCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
    @Inject(UPDATE_WORKSPACE_MISSION_STATUS)
    private readonly updateMissionStatus: UpdateWorkspaceMissionStatus,
  ) {}
  async execute(command: SetMissionActiveCommand) {
    this.missionOverlay.setActive(command.input.missionId);
    if (command.input.documentId) {
      void this.updateMissionStatus
        .conduct({
          missionId: command.input.missionId,
          documentId: command.input.documentId,
          status: 'active',
        })
        .catch(err => console.warn('[setMissionActive] 저장 실패:', err));
    }
    return { ok: true };
  }
}

@CommandHandler(ConfirmMissionDeployCommand)
export class ConfirmMissionDeployHandler implements ICommandHandler<ConfirmMissionDeployCommand> {
  constructor(
    @Inject(WORKSPACE_MISSION_OVERLAY)
    private readonly missionOverlay: WorkspaceMissionOverlay,
    @Inject(WRITE_WORKSPACE_MISSION_DEPLOY_RECORD)
    private readonly writeMissionDeployRecord: WriteWorkspaceMissionDeployRecord,
  ) {}
  async execute(command: ConfirmMissionDeployCommand) {
    this.missionOverlay.confirmDeploy(command.input.missionId, command.input.reportId);
    void this.writeMissionDeployRecord
      .conduct(command.input)
      .catch(err => console.warn('[confirmMissionDeploy] 저장 실패:', err));
    return { ok: true, confirmedAt: command.input.confirmedAt ?? new Date().toISOString() };
  }
}

export const missionWorkflowCommandHandlers = [
  AssignMissionHandler,
  UnassignMissionHandler,
  UpdateMissionGoalHandler,
  ExtractMissionsHandler,
  SetMissionActiveHandler,
  ConfirmMissionDeployHandler,
];
