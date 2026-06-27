import type { DeployMissionReportCommand as DeployMissionReportInput } from '@collab/service-reporting';

export class DeployMissionReportCommand {
  constructor(readonly input: DeployMissionReportInput) {}
}
