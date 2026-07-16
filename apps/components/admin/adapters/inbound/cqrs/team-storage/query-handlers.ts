import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  READ_TEAM_STORAGE_STATUS,
  type ReadTeamStorageStatus,
} from '../../../../composition/team-storage/team-storage.tokens.js';
import { ReadTeamStorageStatusQuery } from './queries.js';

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

export const teamStorageQueryHandlers = [ReadTeamStorageStatusHandler];
