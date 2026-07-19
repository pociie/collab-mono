import type { WorkspaceStorageAdapterKind as WorkspaceStorageAdapter } from '@collab/feature-workspace-model/inbound';

export class SetWorkspaceStorageCommand {
  constructor(readonly adapter: WorkspaceStorageAdapter) {}
}

export class ConfigureWorkspaceStorageCommand {
  constructor(
    readonly input: {
      adapter?: WorkspaceStorageAdapter;
      notionToken?: string;
      notionDocumentsDbId?: string;
      obsidianApiUrl?: string;
      obsidianApiKey?: string;
    },
  ) {}
}

export class TestWorkspaceStorageCommand {
  constructor(
    readonly input: {
      adapter: WorkspaceStorageAdapter;
      notionToken?: string;
      notionDocumentsDbId?: string;
      obsidianApiUrl?: string;
      obsidianApiKey?: string;
      areaIds?: string[];
    },
  ) {}
}

export class ReloadWorkspaceStorageCommand {}
