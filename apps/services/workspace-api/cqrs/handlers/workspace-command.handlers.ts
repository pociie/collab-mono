import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { PreparedGraphService } from '../../prepared-graph.service.js';
import { MissionOverlayService } from '../../store/mission-overlay.service.js';
import { WorkspaceReadRepository } from '../../store/workspace-read.repository.js';
import { WorkspaceStorageConfigService } from '../../store/workspace-storage-config.service.js';
import {
  AssignMissionCommand,
  ClearPreparedGraphCommand,
  ConfigureWorkspaceStorageCommand,
  ConfirmMissionDeployCommand,
  CreateWorkspaceDocumentCommand,
  ExtractMissionsCommand,
  ReloadWorkspaceStorageCommand,
  SetMissionActiveCommand,
  SetPreparedGraphCommand,
  SetWorkspaceStorageCommand,
  TestWorkspaceStorageCommand,
  UnassignMissionCommand,
  UpdateMissionGoalCommand,
} from '../commands/workspace.commands.js';

@CommandHandler(CreateWorkspaceDocumentCommand)
export class CreateWorkspaceDocumentHandler implements ICommandHandler<CreateWorkspaceDocumentCommand> {
  constructor(private readonly repository: WorkspaceReadRepository) {}
  execute(command: CreateWorkspaceDocumentCommand) {
    return this.repository.createDocument(command.input);
  }
}

@CommandHandler(SetWorkspaceStorageCommand)
export class SetWorkspaceStorageHandler implements ICommandHandler<SetWorkspaceStorageCommand> {
  constructor(private readonly repository: WorkspaceReadRepository) {}
  async execute(command: SetWorkspaceStorageCommand) {
    await this.repository.setAdapter(command.adapter);
    return this.repository.status;
  }
}

@CommandHandler(ConfigureWorkspaceStorageCommand)
export class ConfigureWorkspaceStorageHandler implements ICommandHandler<ConfigureWorkspaceStorageCommand> {
  constructor(
    private readonly config: WorkspaceStorageConfigService,
    private readonly repository: WorkspaceReadRepository,
  ) {}
  async execute(command: ConfigureWorkspaceStorageCommand) {
    await this.config.configure(command.input);
    await this.repository.reload();
    return this.repository.status;
  }
}

@CommandHandler(TestWorkspaceStorageCommand)
export class TestWorkspaceStorageHandler implements ICommandHandler<TestWorkspaceStorageCommand> {
  constructor(private readonly repository: WorkspaceReadRepository) {}
  execute(command: TestWorkspaceStorageCommand) {
    const { adapter, ...overrides } = command.input;
    return this.repository.testAdapter(adapter, overrides);
  }
}

@CommandHandler(ReloadWorkspaceStorageCommand)
export class ReloadWorkspaceStorageHandler implements ICommandHandler<ReloadWorkspaceStorageCommand> {
  constructor(private readonly repository: WorkspaceReadRepository) {}
  async execute() {
    await this.repository.reload();
    let manifestSync: { synced: number; skipped: number; errors: number } | undefined;
    const { current, notionConfigured } = this.repository.status;
    if (current === 'notion' && notionConfigured) {
      manifestSync = await this.repository.syncNotionManifests({
        scope: 'full',
        triggeredBy: 'manual-sync',
      });
    }
    return { ...this.repository.status, manifestSync };
  }
}

@CommandHandler(SetPreparedGraphCommand)
export class SetPreparedGraphHandler implements ICommandHandler<SetPreparedGraphCommand> {
  constructor(private readonly preparedGraph: PreparedGraphService) {}
  async execute(command: SetPreparedGraphCommand) {
    this.preparedGraph.set(command.graph);
    return { ok: true };
  }
}

@CommandHandler(ClearPreparedGraphCommand)
export class ClearPreparedGraphHandler implements ICommandHandler<ClearPreparedGraphCommand> {
  constructor(private readonly preparedGraph: PreparedGraphService) {}
  async execute() {
    this.preparedGraph.clear();
    return { ok: true };
  }
}

@CommandHandler(AssignMissionCommand)
export class AssignMissionHandler implements ICommandHandler<AssignMissionCommand> {
  constructor(private readonly missionOverlay: MissionOverlayService) {}
  async execute(command: AssignMissionCommand) {
    this.missionOverlay.assign(command.input.goalId, command.input.assigneeId);
    return { ok: true };
  }
}

@CommandHandler(UnassignMissionCommand)
export class UnassignMissionHandler implements ICommandHandler<UnassignMissionCommand> {
  constructor(private readonly missionOverlay: MissionOverlayService) {}
  async execute(command: UnassignMissionCommand) {
    this.missionOverlay.unassign(command.input.goalId);
    return { ok: true };
  }
}

@CommandHandler(UpdateMissionGoalCommand)
export class UpdateMissionGoalHandler implements ICommandHandler<UpdateMissionGoalCommand> {
  constructor(private readonly missionOverlay: MissionOverlayService) {}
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
    private readonly missionOverlay: MissionOverlayService,
    private readonly repository: WorkspaceReadRepository,
  ) {}
  async execute(command: ExtractMissionsCommand) {
    const novel = this.missionOverlay.recordExtraction(
      command.input.documentId,
      command.input.sourceAnchorIds,
    );
    const skipped = command.input.sourceAnchorIds.filter(id => !novel.includes(id));
    if (novel.length > 0) {
      void this.repository.writeExtractionRecord(command.input.documentId, novel).catch(err =>
        console.warn('[extractMissions] 저장 실패:', err),
      );
    }
    return { ok: true, extracted: novel, skipped };
  }
}

@CommandHandler(SetMissionActiveCommand)
export class SetMissionActiveHandler implements ICommandHandler<SetMissionActiveCommand> {
  constructor(
    private readonly missionOverlay: MissionOverlayService,
    private readonly repository: WorkspaceReadRepository,
  ) {}
  async execute(command: SetMissionActiveCommand) {
    this.missionOverlay.setActive(command.input.missionId);
    if (command.input.documentId) {
      void this.repository.updateSidecarMissionStatus(
        command.input.missionId,
        command.input.documentId,
        'active',
      ).catch(err => console.warn('[setMissionActive] 저장 실패:', err));
    }
    return { ok: true };
  }
}

@CommandHandler(ConfirmMissionDeployCommand)
export class ConfirmMissionDeployHandler implements ICommandHandler<ConfirmMissionDeployCommand> {
  constructor(
    private readonly missionOverlay: MissionOverlayService,
    private readonly repository: WorkspaceReadRepository,
  ) {}
  async execute(command: ConfirmMissionDeployCommand) {
    this.missionOverlay.confirmDeploy(command.input.missionId, command.input.reportId);
    void this.repository.writeMissionDeployRecord(command.input).catch(err =>
      console.warn('[confirmMissionDeploy] 저장 실패:', err),
    );
    return { ok: true, confirmedAt: command.input.confirmedAt ?? new Date().toISOString() };
  }
}
