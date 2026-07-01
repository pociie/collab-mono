import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import {
  workspaceCommandHandlers,
  workspaceQueryHandlers,
} from '../../adapters/inbound/cqrs/index.js';
import { WorkspaceReadModelModule } from '../workspace-read-model/workspace-read-model.module.js';
import { WorkspaceStorageModule } from '../workspace-storage/workspace-storage.module.js';

@Module({
  imports: [CqrsModule, WorkspaceStorageModule, WorkspaceReadModelModule],
  providers: [
    ...workspaceCommandHandlers,
    ...workspaceQueryHandlers,
  ],
  exports: [CqrsModule],
})
export class WorkspaceCqrsModule {}
