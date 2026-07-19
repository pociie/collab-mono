export class ReadGoalWorkspaceQuery {
  constructor(
    readonly missionId: string,
    readonly goalId: string,
  ) {}
}

export class ReadMissionGoalsWorkspaceQuery {
  constructor(readonly missionId: string) {}
}

export class ReadMissionSummaryQuery {
  constructor(readonly missionId: string) {}
}
