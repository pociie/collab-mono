export class ReportMissionDeployedEvent {
  constructor(readonly payload: {
    reportId: string;
    missionId: string;
    revision: number;
  }) {}
}
