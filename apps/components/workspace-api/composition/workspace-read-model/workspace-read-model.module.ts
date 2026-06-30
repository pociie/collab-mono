import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { WORKSPACE_QUERY_PROVIDERS } from './workspace-read-model.providers.js';
import { WorkspaceStorageModule } from '../workspace-storage/workspace-storage.module.js';

@Module({
  imports: [WorkspaceStorageModule],
  providers: WORKSPACE_QUERY_PROVIDERS,
  exports: WORKSPACE_QUERY_PROVIDERS,
})
export class WorkspaceReadModelModule {}

export { WorkspaceReadModelModule as WorkspaceQueryModule };
