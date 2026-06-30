import type {
  TeamStorageTestResult,
  TestTeamStorage,
  TestTeamStorageInput,
} from '../../ports/inbound/team-storage.js';

export interface TeamStorageTestReader {
  readonly discoveredDatabaseId?: string;
  loadTeams(): Promise<readonly unknown[]>;
}

export interface TeamStorageTestReaderHandle {
  readonly reader: TeamStorageTestReader;
  readonly resolvedTeamsDbId?: string;
}

export interface TestTeamStorageDependencies {
  createReader(input: TestTeamStorageInput): TeamStorageTestReaderHandle;
}

export function createTestTeamStorageUseCase(
  dependencies: TestTeamStorageDependencies,
): TestTeamStorage {
  return {
    async conduct(input): Promise<TeamStorageTestResult> {
      try {
        const { reader, resolvedTeamsDbId } = dependencies.createReader(input);
        const loaded = await reader.loadTeams();
        const discovered: Record<string, string> = {};
        const teamsDbId = reader.discoveredDatabaseId || resolvedTeamsDbId;
        if (teamsDbId) discovered['teamsDbId'] = teamsDbId;

        return {
          ok: true,
          adapter: input.adapter,
          itemCount: loaded.length,
          discovered: Object.keys(discovered).length > 0 ? discovered : undefined,
          diagnostics: [],
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          ok: false,
          adapter: input.adapter,
          diagnostics: [{
            code: 'team.storage_test_failed',
            severity: 'error',
            message,
            target: 'team',
          }],
        };
      }
    },
  };
}
