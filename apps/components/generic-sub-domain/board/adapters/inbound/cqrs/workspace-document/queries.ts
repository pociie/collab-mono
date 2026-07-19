export class ReadWorkspaceDataQuery {
  constructor(
    readonly teamId: string,
    readonly projectId?: string,
  ) {}
}

export class ReadDashboardOverviewQuery {
  constructor(
    readonly teamId: string,
    readonly activeDocId?: string,
  ) {}
}

export class ReadDashboardDeadlinesQuery {
  constructor(readonly teamId: string) {}
}

export class ReadRevisionQuery {}

export class ReadWorkspaceDiagnosticsQuery {
  constructor(readonly teamId?: string) {}
}
