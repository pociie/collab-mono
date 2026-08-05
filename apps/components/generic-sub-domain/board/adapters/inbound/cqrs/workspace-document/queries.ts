export class ReadWorkspaceDataQuery {
  constructor(
    readonly teamId: string,
    readonly projectId?: string,
    readonly allowedProjectIds?: readonly string[],
  ) {}
}

export class ReadDashboardOverviewQuery {
  constructor(
    readonly teamId: string,
    readonly activeDocId?: string,
    readonly allowedProjectIds?: readonly string[],
  ) {}
}

export class ReadDashboardDeadlinesQuery {
  constructor(readonly teamId: string) {}
}

export class ReadRevisionQuery {
  constructor(
    readonly teamId: string,
    readonly allowedProjectIds: readonly string[],
  ) {}
}

export class ReadWorkspaceDiagnosticsQuery {
  constructor(readonly teamId?: string) {}
}
