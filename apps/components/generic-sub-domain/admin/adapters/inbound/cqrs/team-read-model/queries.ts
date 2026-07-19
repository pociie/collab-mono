export class ReadTeamNavigationQuery {
  constructor(readonly activeTeamId?: string) {}
}

export class ReadTeamDashboardSummaryQuery {
  constructor(readonly teamId: string) {}
}

export class ReadTeamWorkAreasQuery {
  constructor(readonly teamId: string) {}
}

export class ReadTeamWorkspaceContextQuery {
  constructor(readonly input: { teamId: string; userId: string }) {}
}

export class ListTeamStoreRecordsQuery {}

export class ReadTeamHealthQuery {}
