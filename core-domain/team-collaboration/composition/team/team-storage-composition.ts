import type {
  ConfigureTeamStorage,
  ConfigureTeamStorageInput,
  ReadTeamStorageStatus,
  ReloadTeamStorage,
  SwitchTeamStorage,
  TeamStorageAdapterKind,
  TeamStorageEndpointStatus,
  TestTeamStorage,
  TestTeamStorageInput,
} from '../../inbound.js';
import type {
  TeamStoreRecord,
} from '../../read-model.js';
import { TeamNotionAdapter } from '../../adapters/outbound/notion/team-notion.adapter.js';
import { TeamObsidianAdapter } from '../../adapters/outbound/obsidian/team-obsidian.adapter.js';
import {
  createTestTeamStorageUseCase,
  type TeamStorageTestReader,
  type TeamStorageTestReaderHandle,
  type TestTeamStorageDependencies,
} from '../../application/use-cases/storage-endpoint/test-team-storage-use-case.js';

export type {
  TeamStorageTestReader,
  TeamStorageTestReaderHandle,
  TestTeamStorageDependencies,
};

export interface TeamStorageCompositionDependencies
  extends TestTeamStorageDependencies {
  readStatus(): TeamStorageEndpointStatus;
  configureStorage(input: ConfigureTeamStorageInput): Promise<void>;
  reloadStorage(): Promise<void>;
  switchStorage(adapter: TeamStorageAdapterKind): Promise<void>;
}

export interface TeamStorageCompositionDescriptor {
  readonly configureStorage: ConfigureTeamStorage;
  readonly readStorageStatus: ReadTeamStorageStatus;
  readonly reloadStorage: ReloadTeamStorage;
  readonly switchStorage: SwitchTeamStorage;
  readonly testStorage: TestTeamStorage;
}

export function createTeamStorageComposition(
  dependencies: TeamStorageCompositionDependencies,
): TeamStorageCompositionDescriptor {
  const readStorageStatus: ReadTeamStorageStatus = {
    conduct: () => dependencies.readStatus(),
  };

  const configureStorage: ConfigureTeamStorage = {
    async conduct(input) {
      await dependencies.configureStorage(input);
      await dependencies.reloadStorage();
      return dependencies.readStatus();
    },
  };

  const reloadStorage: ReloadTeamStorage = {
    async conduct() {
      await dependencies.reloadStorage();
      return dependencies.readStatus();
    },
  };

  const switchStorage: SwitchTeamStorage = {
    async conduct(adapter) {
      await dependencies.switchStorage(adapter);
      return dependencies.readStatus();
    },
  };

  return {
    configureStorage,
    readStorageStatus,
    reloadStorage,
    switchStorage,
    testStorage: createTestTeamStorageUseCase({
      createReader: (input: TestTeamStorageInput) =>
        dependencies.createReader(input),
    }),
  };
}

export interface TeamStorageReader {
  loadTeams(): Promise<TeamStoreRecord[]>;
  discoveredDatabaseId?: string;
}

export interface TeamStorageReaderHandle {
  reader: TeamStorageReader;
  resolvedTeamsDbId?: string;
}

export interface TeamStorageReaderConfig {
  adapter?: TeamStorageAdapterKind;
  notionToken?: string;
  notionTeamsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

class NoTeamStorageReader implements TeamStorageReader {
  async loadTeams(): Promise<TeamStoreRecord[]> {
    return [];
  }
}

export function createTeamStorageReader(
  config: TeamStorageReaderConfig,
): TeamStorageReaderHandle {
  if (!config.adapter) {
    return { reader: new NoTeamStorageReader() };
  }

  if (config.adapter === 'obsidian') {
    return {
      reader: new TeamObsidianAdapter(
        config.obsidianApiUrl ?? '',
        config.obsidianApiKey ?? '',
      ),
    };
  }

  return {
    reader: new TeamNotionAdapter(
      config.notionToken ?? '',
      config.notionTeamsDbId ?? '',
    ),
    resolvedTeamsDbId: config.notionTeamsDbId,
  };
}
