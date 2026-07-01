import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { WORKSPACE_RUNTIME_PROVIDERS } from '../runtime/workspace-runtime.providers.js';
import { WORKSPACE_STORAGE_PROVIDERS } from './workspace-storage.providers.js';
import { WorkspaceStorageConfigService } from '../../adapters/outbound/storage/runtime-config/workspace-storage-config.service.js';
import {
  WORKSPACE_CACHE,
  WORKSPACE_JOURNAL,
  WORKSPACE_MISSION_OVERLAY,
  WORKSPACE_PREPARED_GRAPH,
} from '../runtime/workspace-runtime.tokens.js';

@Module({
  providers: [
    ...WORKSPACE_RUNTIME_PROVIDERS,
    ...WORKSPACE_STORAGE_PROVIDERS,
  ],
  exports: [
    ...WORKSPACE_RUNTIME_PROVIDERS,
    ...WORKSPACE_STORAGE_PROVIDERS,
    WorkspaceStorageConfigService,
    WORKSPACE_CACHE,
    WORKSPACE_JOURNAL,
    WORKSPACE_MISSION_OVERLAY,
    WORKSPACE_PREPARED_GRAPH,
  ],
})
export class WorkspaceStorageModule {}
