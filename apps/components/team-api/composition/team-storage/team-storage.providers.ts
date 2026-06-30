import {
  createTeamStorageComposition,
  type TeamStorageCompositionDescriptor,
} from '@collab/feature-team-collaboration/composition';
import {
  ConfigureTeamStorageUseCase,
  ReadTeamBootstrapUseCase,
  ReadTeamStorageStatusUseCase,
  ReloadTeamStorageUseCase,
  SwitchTeamStorageUseCase,
  TestTeamStorageUseCase,
} from '../../application/use-cases/team-storage/team-storage.use-cases.js';
import { StorageConfigService } from '../../adapters/outbound/storage/runtime-config/storage-config.service.js';
import { TeamAgentSettingsStorage } from '../../adapters/outbound/storage/team-agent-settings.storage.js';
import { TeamStorageSession } from '../../adapters/outbound/storage/team-storage-session.js';
import { TeamStorageAdapterFactory } from './team-storage-adapter.factory.js';
import {
  CONFIGURE_TEAM_STORAGE,
  READ_TEAM_BOOTSTRAP,
  READ_TEAM_STORAGE_STATUS,
  RELOAD_TEAM_STORAGE,
  SWITCH_TEAM_STORAGE,
  TEAM_STORAGE_COMPOSITION,
  TEST_TEAM_STORAGE,
} from './team-storage.tokens.js';

export const TEAM_STORAGE_PROVIDERS = [
  StorageConfigService,
  TeamStorageAdapterFactory,
  TeamStorageSession,
  TeamAgentSettingsStorage,
  {
    provide: TEAM_STORAGE_COMPOSITION,
    useFactory: (
      config: StorageConfigService,
      session: TeamStorageSession,
      adapters: TeamStorageAdapterFactory,
    ): TeamStorageCompositionDescriptor =>
      createTeamStorageComposition({
        readStatus: () => {
          const status = session.status;
          return {
            current: status.current,
            available: status.available,
            configured: {
              obsidian: status.obsidianConfigured,
              notion: status.notionConfigured,
            },
            revision: status.revision,
            lastSyncedAt: status.lastSyncedAt,
            itemCount: status.itemCount,
            refreshMs: status.refreshMs,
            error: status.error,
            details: {
              ...(status.obsidianApiUrl ? { obsidianApiUrl: status.obsidianApiUrl } : {}),
            },
          };
        },
        configureStorage: input => config.configure(input),
        reloadStorage: () => session.reload(),
        switchStorage: adapter => session.setAdapter(adapter),
        createReader: input => adapters.createReader(input.adapter, input),
      }),
    inject: [StorageConfigService, TeamStorageSession, TeamStorageAdapterFactory],
  },
  {
    provide: ReadTeamStorageStatusUseCase,
    useFactory: (composition: TeamStorageCompositionDescriptor) =>
      new ReadTeamStorageStatusUseCase(composition),
    inject: [TEAM_STORAGE_COMPOSITION],
  },
  {
    provide: ConfigureTeamStorageUseCase,
    useFactory: (composition: TeamStorageCompositionDescriptor) =>
      new ConfigureTeamStorageUseCase(composition),
    inject: [TEAM_STORAGE_COMPOSITION],
  },
  {
    provide: TestTeamStorageUseCase,
    useFactory: (composition: TeamStorageCompositionDescriptor) =>
      new TestTeamStorageUseCase(composition),
    inject: [TEAM_STORAGE_COMPOSITION],
  },
  {
    provide: SwitchTeamStorageUseCase,
    useFactory: (composition: TeamStorageCompositionDescriptor) =>
      new SwitchTeamStorageUseCase(composition),
    inject: [TEAM_STORAGE_COMPOSITION],
  },
  {
    provide: ReloadTeamStorageUseCase,
    useFactory: (composition: TeamStorageCompositionDescriptor) =>
      new ReloadTeamStorageUseCase(composition),
    inject: [TEAM_STORAGE_COMPOSITION],
  },
  {
    provide: ReadTeamBootstrapUseCase,
    useFactory: (session: TeamStorageSession) =>
      new ReadTeamBootstrapUseCase(session),
    inject: [TeamStorageSession],
  },
  { provide: READ_TEAM_STORAGE_STATUS, useExisting: ReadTeamStorageStatusUseCase },
  { provide: CONFIGURE_TEAM_STORAGE, useExisting: ConfigureTeamStorageUseCase },
  { provide: TEST_TEAM_STORAGE, useExisting: TestTeamStorageUseCase },
  { provide: SWITCH_TEAM_STORAGE, useExisting: SwitchTeamStorageUseCase },
  { provide: RELOAD_TEAM_STORAGE, useExisting: ReloadTeamStorageUseCase },
  { provide: READ_TEAM_BOOTSTRAP, useExisting: ReadTeamBootstrapUseCase },
];
