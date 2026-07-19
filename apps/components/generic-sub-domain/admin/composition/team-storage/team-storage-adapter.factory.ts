import { Inject, Injectable } from '@nestjs/common';
import {
  createTeamAgentSettingsStore,
  createTeamRuntimeProfileWriter,
  createTeamStorageReader,
  type TeamAgentSettingsStore,
  type TeamStorageReaderHandle,
} from '@collab/feature-team-collaboration/composition';
import type { TeamAgentSettingsDto } from '@collab/app-admin';
import { StorageConfigService } from '../../adapters/outbound/storage/runtime-config/storage-config.service.js';
import type { StorageAdapterType } from '../../adapters/outbound/storage/runtime-config/storage-config.service.js';

export interface TeamStorageReaderOverrides {
  notionToken?: string;
  notionTeamsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

@Injectable()
export class TeamStorageAdapterFactory {
  constructor(@Inject(StorageConfigService) private readonly config: StorageConfigService) {}

  createReader(
    adapter: StorageAdapterType | undefined,
    overrides: TeamStorageReaderOverrides = {},
  ): TeamStorageReaderHandle {
    return createTeamStorageReader({
      adapter,
      notionToken: overrides.notionToken ?? this.config.notionToken,
      notionTeamsDbId: overrides.notionTeamsDbId ?? this.config.notionTeamsDbId,
      obsidianApiUrl: overrides.obsidianApiUrl ?? this.config.obsidianApiUrl,
      obsidianApiKey: overrides.obsidianApiKey ?? this.config.obsidianApiKey,
    });
  }

  createAgentSettingsStore(): TeamAgentSettingsStore | undefined {
    return createTeamAgentSettingsStore({
      adapter: this.config.adapter,
      obsidianApiUrl: this.config.obsidianApiUrl,
      obsidianApiKey: this.config.obsidianApiKey,
    });
  }

  async writeRuntimeProfile(dto: TeamAgentSettingsDto): Promise<void> {
    await createTeamRuntimeProfileWriter(this.config).writeTeamProfile(dto);
  }
}
