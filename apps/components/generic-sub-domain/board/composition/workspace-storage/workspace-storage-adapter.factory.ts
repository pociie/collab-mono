import { Inject, Injectable } from '@nestjs/common';
import {
  createWorkspaceNotionStoragePort,
  createWorkspaceObsidianStoragePort,
  createWorkspaceStorageReader,
  type WorkspaceNotionStoragePort,
  type WorkspaceObsidianStoragePort,
  type WorkspaceStorageReader,
} from '@collab/feature-workspace-model/composition';
import type { WorkspaceStorageAdapterKind as WorkspaceStorageAdapter } from '@collab/feature-workspace-model/inbound';
import { WorkspaceStorageConfigService } from '../../adapters/outbound/storage/runtime-config/workspace-storage-config.service.js';

export interface WorkspaceStorageReaderOverrides {
  notionToken?: string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

@Injectable()
export class WorkspaceStorageAdapterFactory {
  constructor(
    @Inject(WorkspaceStorageConfigService) private readonly config: WorkspaceStorageConfigService,
  ) {}

  createReader(
    adapter: WorkspaceStorageAdapter | undefined,
    overrides: WorkspaceStorageReaderOverrides = {},
  ): WorkspaceStorageReader {
    return createWorkspaceStorageReader({
      adapter,
      notionToken: overrides.notionToken ?? this.config.notionToken,
      notionDocumentsDbId: overrides.notionDocumentsDbId ?? this.config.notionDocumentsDbId,
      obsidianApiUrl: overrides.obsidianApiUrl ?? this.config.obsidianApiUrl,
      obsidianApiKey: overrides.obsidianApiKey ?? this.config.obsidianApiKey,
      defaultTeamId: this.config.defaultTeamId,
    });
  }

  createObsidianAdapter(
    overrides: WorkspaceStorageReaderOverrides = {},
    defaultTeamId = this.config.defaultTeamId,
  ): WorkspaceObsidianStoragePort {
    return createWorkspaceObsidianStoragePort({
      obsidianApiUrl: overrides.obsidianApiUrl ?? this.config.obsidianApiUrl,
      obsidianApiKey: overrides.obsidianApiKey ?? this.config.obsidianApiKey,
      defaultTeamId,
    });
  }

  createNotionAdapter(overrides: WorkspaceStorageReaderOverrides = {}): WorkspaceNotionStoragePort {
    return createWorkspaceNotionStoragePort({
      notionToken: overrides.notionToken ?? this.config.notionToken,
      notionDocumentsDbId: overrides.notionDocumentsDbId ?? this.config.notionDocumentsDbId,
      defaultTeamId: this.config.defaultTeamId,
    });
  }
}
