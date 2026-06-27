export class ReadWorkspaceDataQuery {
  constructor(readonly teamId: string, readonly projectId?: string) {}
}

export class ReadDashboardOverviewQuery {
  constructor(readonly teamId: string, readonly activeDocId?: string) {}
}

export class ReadDashboardDeadlinesQuery {
  constructor(readonly teamId: string) {}
}

export class ReadGoalWorkspaceQuery {
  constructor(readonly missionId: string, readonly goalId: string) {}
}

export class ReadMissionGoalsWorkspaceQuery {
  constructor(readonly missionId: string) {}
}

export class ReadMissionSummaryQuery {
  constructor(readonly missionId: string) {}
}

export class ReadRevisionQuery {}

export class ReadWorkspaceDiagnosticsQuery {
  constructor(readonly teamId?: string) {}
}

export class ReadWorkspaceStorageStatusQuery {}

export class ReadWorkspaceHealthQuery {}
