import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  READ_TEAM_BOOTSTRAP,
  READ_TEAM_STORAGE_STATUS,
  type ReadTeamBootstrap,
  type ReadTeamStorageStatus,
} from '../../../../composition/team-storage/team-storage.tokens.js';
import {
  ReadTeamBootstrapQuery,
  ReadTeamStorageStatusQuery,
} from './queries.js';

@QueryHandler(ReadTeamStorageStatusQuery)
export class ReadTeamStorageStatusHandler implements IQueryHandler<ReadTeamStorageStatusQuery> {
  constructor(
    @Inject(READ_TEAM_STORAGE_STATUS)
    private readonly readStorageStatus: ReadTeamStorageStatus,
  ) {}
  async execute() {
    return this.readStorageStatus.conduct();
  }
}

@QueryHandler(ReadTeamBootstrapQuery)
export class ReadTeamBootstrapHandler implements IQueryHandler<ReadTeamBootstrapQuery> {
  constructor(
    @Inject(READ_TEAM_BOOTSTRAP)
    private readonly readTeamBootstrap: ReadTeamBootstrap,
  ) {}
  async execute() {
    return this.readTeamBootstrap.conduct();
  }
}

export const teamStorageQueryHandlers = [
  ReadTeamStorageStatusHandler,
  ReadTeamBootstrapHandler,
];
