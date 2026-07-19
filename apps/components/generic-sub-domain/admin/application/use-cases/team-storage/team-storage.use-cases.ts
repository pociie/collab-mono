import type { StorageEndpointStatusDto, StorageTestResultDto } from '@collab/app-admin';
import type { TeamStorageEndpointStatus } from '@collab/feature-team-collaboration/inbound';
import type { StorageAdapterKind } from '../../../read-model.js';
import type { TeamStorageOperationsPort } from '../../ports/outbound/team-storage-operations.js';
import type {
  ConfigureTeamStorage,
  ConfigureTeamStorageInput,
  ReadTeamStorageStatus,
  ReloadTeamStorage,
  SwitchTeamStorage,
  TestTeamStorage,
  TestTeamStorageInput,
} from '../../ports/inbound/team-storage.js';

function toEndpointStatus(status: TeamStorageEndpointStatus): StorageEndpointStatusDto {
  return {
    service: 'team',
    current: status.current,
    available: status.available,
    configured: status.configured,
    revision: status.revision,
    lastSyncedAt: status.lastSyncedAt,
    itemCount: status.itemCount,
    refreshMs: status.refreshMs,
    error: status.error,
    details: status.details,
  };
}

export class ReadTeamStorageStatusUseCase implements ReadTeamStorageStatus {
  constructor(private readonly storage: TeamStorageOperationsPort) {}

  conduct(): StorageEndpointStatusDto {
    return toEndpointStatus(this.storage.readStorageStatus.conduct());
  }
}

export class ConfigureTeamStorageUseCase implements ConfigureTeamStorage {
  constructor(private readonly storage: TeamStorageOperationsPort) {}

  async conduct(input: ConfigureTeamStorageInput): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.storage.configureStorage.conduct(input));
  }
}

export class TestTeamStorageUseCase implements TestTeamStorage {
  constructor(private readonly storage: TeamStorageOperationsPort) {}

  async conduct(input: TestTeamStorageInput): Promise<StorageTestResultDto> {
    const result = await this.storage.testStorage.conduct(input);
    return {
      ok: result.ok,
      adapter: input.adapter,
      service: 'team',
      itemCount: result.itemCount,
      discovered: result.discovered,
      diagnostics: result.diagnostics,
    };
  }
}

export class SwitchTeamStorageUseCase implements SwitchTeamStorage {
  constructor(private readonly storage: TeamStorageOperationsPort) {}

  async conduct(adapter: StorageAdapterKind): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.storage.switchStorage.conduct(adapter));
  }
}

export class ReloadTeamStorageUseCase implements ReloadTeamStorage {
  constructor(private readonly storage: TeamStorageOperationsPort) {}

  async conduct(): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.storage.reloadStorage.conduct());
  }
}
