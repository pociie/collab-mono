import { Inject, Injectable } from '@nestjs/common';
import {
  defaultModelProviders,
  type TeamAgentSettingsDto,
} from '../../../domain/agent-settings/index.js';
import { TeamStorageAdapterFactory } from '../../../composition/team-storage/team-storage-adapter.factory.js';
import { StorageConfigService } from './runtime-config/storage-config.service.js';

@Injectable()
export class TeamAgentSettingsStorage {
  constructor(
    @Inject(StorageConfigService)
    private readonly config: StorageConfigService,
    @Inject(TeamStorageAdapterFactory)
    private readonly adapters: TeamStorageAdapterFactory,
  ) {}

  async read(teamId: string): Promise<TeamAgentSettingsDto> {
    if (this.config.adapter !== 'obsidian') {
      return {
        teamId,
        defaultModel: 'codex-mini-latest',
        modelProviders: defaultModelProviders(),
        entries: [],
        declarations: [],
      };
    }
    const adapter = this.adapters.createAgentSettingsStore();
    const raw = (await adapter?.loadAgentSettings()) ?? {
      entries: [],
      declarations: [],
      modelProviders: [],
      defaultModel: 'codex-mini-latest',
    };
    return {
      teamId,
      ...raw,
      modelProviders: raw.modelProviders.length > 0 ? raw.modelProviders : defaultModelProviders(),
    };
  }

  async write(dto: TeamAgentSettingsDto): Promise<void> {
    if (this.config.adapter !== 'obsidian') return;
    const adapter = this.adapters.createAgentSettingsStore();
    if (!adapter) return;
    await adapter.writeAgentSettings(dto.teamId, dto);
    await this.adapters.writeRuntimeProfile(dto);
  }
}
