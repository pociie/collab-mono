import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  LIST_TEAM_STORE_RECORDS,
  READ_TEAM_DASHBOARD_SUMMARY,
  READ_TEAM_NAVIGATION,
  READ_TEAM_WORKSPACE_CONTEXT,
  READ_TEAM_WORK_AREAS,
  type ListTeamStoreRecords,
  type ReadTeamDashboardSummary,
  type ReadTeamNavigation,
  type ReadTeamWorkAreas,
  type ReadTeamWorkspaceContext,
} from '../../../../composition/team-read-model/team-read-model.tokens.js';
import {
  ListTeamStoreRecordsQuery,
  ReadTeamDashboardSummaryQuery,
  ReadTeamHealthQuery,
  ReadTeamNavigationQuery,
  ReadTeamWorkAreasQuery,
  ReadTeamWorkspaceContextQuery,
} from './queries.js';
import { mapUseCaseError } from '../use-case-error.mapper.js';

@QueryHandler(ReadTeamNavigationQuery)
export class ReadTeamNavigationHandler implements IQueryHandler<ReadTeamNavigationQuery> {
  constructor(
    @Inject(READ_TEAM_NAVIGATION)
    private readonly readNavigation: ReadTeamNavigation,
  ) {}
  execute(query: ReadTeamNavigationQuery) {
    return mapUseCaseError(() =>
      this.readNavigation.conduct({ activeTeamId: query.activeTeamId }),
    );
  }
}

@QueryHandler(ReadTeamDashboardSummaryQuery)
export class ReadTeamDashboardSummaryHandler implements IQueryHandler<ReadTeamDashboardSummaryQuery> {
  constructor(
    @Inject(READ_TEAM_DASHBOARD_SUMMARY)
    private readonly readDashboardSummary: ReadTeamDashboardSummary,
  ) {}
  execute(query: ReadTeamDashboardSummaryQuery) {
    return mapUseCaseError(() =>
      this.readDashboardSummary.conduct({ teamId: query.teamId }),
    );
  }
}

@QueryHandler(ReadTeamWorkAreasQuery)
export class ReadTeamWorkAreasHandler implements IQueryHandler<ReadTeamWorkAreasQuery> {
  constructor(
    @Inject(READ_TEAM_WORK_AREAS)
    private readonly readWorkAreas: ReadTeamWorkAreas,
  ) {}
  execute(query: ReadTeamWorkAreasQuery) {
    return mapUseCaseError(() =>
      this.readWorkAreas.conduct({ teamId: query.teamId }),
    );
  }
}

@QueryHandler(ReadTeamWorkspaceContextQuery)
export class ReadTeamWorkspaceContextHandler implements IQueryHandler<ReadTeamWorkspaceContextQuery> {
  constructor(
    @Inject(READ_TEAM_WORKSPACE_CONTEXT)
    private readonly readWorkspaceContext: ReadTeamWorkspaceContext,
  ) {}
  execute(query: ReadTeamWorkspaceContextQuery) {
    return mapUseCaseError(() =>
      this.readWorkspaceContext.conduct(query.input),
    );
  }
}

@QueryHandler(ListTeamStoreRecordsQuery)
export class ListTeamStoreRecordsHandler implements IQueryHandler<ListTeamStoreRecordsQuery> {
  constructor(
    @Inject(LIST_TEAM_STORE_RECORDS)
    private readonly listTeamStoreRecords: ListTeamStoreRecords,
  ) {}
  execute() {
    return mapUseCaseError(() => this.listTeamStoreRecords.conduct());
  }
}

@QueryHandler(ReadTeamHealthQuery)
export class ReadTeamHealthHandler implements IQueryHandler<ReadTeamHealthQuery> {
  async execute() {
    return { ok: true };
  }
}

export const teamReadModelQueryHandlers = [
  ReadTeamNavigationHandler,
  ReadTeamDashboardSummaryHandler,
  ReadTeamWorkAreasHandler,
  ReadTeamWorkspaceContextHandler,
  ListTeamStoreRecordsHandler,
  ReadTeamHealthHandler,
];
