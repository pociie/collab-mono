import type { DeployMissionReportCommand as DeployMissionReportInput } from '../../application/ports/inbound/deploy-mission-report.js';

export class DeployMissionReportCommand {
  constructor(readonly input: DeployMissionReportInput) {}
}
