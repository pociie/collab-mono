import { Inject, Injectable } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import {
  WORKSPACE_RUNTIME_OPTIONS,
  type ResolvedWorkspaceRuntimeModuleOptions,
} from './workspace-runtime.options.js';
import { WorkspaceStorageSession } from '../../adapters/outbound/storage/workspace-storage-session.js';

@Injectable()
export class WorkspaceRuntimeBootstrapper implements OnModuleInit {
  constructor(
    @Inject(WORKSPACE_RUNTIME_OPTIONS)
    private readonly options: ResolvedWorkspaceRuntimeModuleOptions,
    @Inject(WorkspaceStorageSession)
    private readonly storageSession: WorkspaceStorageSession,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!this.options.bootstrapOnStart) return;
    await this.storageSession.reload();
  }
}
