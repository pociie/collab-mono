import { Inject, Injectable } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import {
  TEAM_RUNTIME_OPTIONS,
  type ResolvedTeamRuntimeModuleOptions,
} from './team-runtime.options.js';
import { TeamStorageSession } from '../../adapters/outbound/storage/team-storage-session.js';

@Injectable()
export class TeamRuntimeBootstrapper implements OnModuleInit {
  constructor(
    @Inject(TEAM_RUNTIME_OPTIONS)
    private readonly options: ResolvedTeamRuntimeModuleOptions,
    @Inject(TeamStorageSession)
    private readonly storageSession: TeamStorageSession,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!this.options.bootstrapOnStart) return;
    await this.storageSession.reload();
  }
}
