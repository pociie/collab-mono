import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  READ_WORKSPACE_STORAGE_STATUS,
  type ReadWorkspaceStorageStatus,
} from '../../../../composition/workspace-storage/workspace-storage.tokens.js';
import { ReadWorkspaceStorageStatusQuery } from './queries.js';

@QueryHandler(ReadWorkspaceStorageStatusQuery)
export class ReadWorkspaceStorageStatusHandler implements IQueryHandler<ReadWorkspaceStorageStatusQuery> {
  constructor(
    @Inject(READ_WORKSPACE_STORAGE_STATUS)
    private readonly readWorkspaceStorageStatus: ReadWorkspaceStorageStatus,
  ) {}
  async execute() {
    return this.readWorkspaceStorageStatus.conduct();
  }
}

export const workspaceStorageQueryHandlers = [
  ReadWorkspaceStorageStatusHandler,
];
