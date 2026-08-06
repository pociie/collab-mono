import { Inject } from '@nestjs/common';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import type { DeployMissionReport } from '../../application/ports/inbound/deploy-mission-report.js';
import { REPORT_DEPLOY_MISSION } from '../../providers/report.tokens.js';
import { DeployMissionReportCommand } from '../commands/deploy-mission-report.command.js';
import { ReportMissionDeployedEvent } from '../events/report-mission-deployed.event.js';

@CommandHandler(DeployMissionReportCommand)
export class DeployMissionReportHandler implements ICommandHandler<DeployMissionReportCommand> {
  constructor(
    @Inject(REPORT_DEPLOY_MISSION) private readonly deployMission: DeployMissionReport,
    @Inject(EventBus)
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: DeployMissionReportCommand) {
    const record = await this.deployMission.execute(command.input);
    this.eventBus.publish(
      new ReportMissionDeployedEvent({
        reportId: command.input.reportId,
        missionId: command.input.missionId,
        revision: record.revision,
      }),
    );
    return record;
  }
}
