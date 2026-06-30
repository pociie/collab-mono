import type { StorageEndpointStatusDto, StorageTestResultDto } from '@collab/app-team-api';
import type { TeamStorageCompositionDescriptor } from '@collab/feature-team-collaboration/composition';
import type { TeamStorageEndpointStatus } from '@collab/feature-team-collaboration/inbound';
import type {
  TeamBootstrapReader,
  TeamBootstrapResult,
} from '../../ports/outbound/team-bootstrap-reader.js';
import type { StorageAdapterKind } from '../../../read-model.js';
import type {
  ConfigureTeamStorage,
  ConfigureTeamStorageInput,
  ReadTeamStorageStatus,
  ReloadTeamStorage,
  SwitchTeamStorage,
  TestTeamStorage,
  TestTeamStorageInput,
} from '../../ports/inbound/team-storage.js';

export interface ReadTeamBootstrap {
  conduct(): TeamBootstrapResult;
}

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
  constructor(private readonly composition: TeamStorageCompositionDescriptor) {}

  conduct(): StorageEndpointStatusDto {
    return toEndpointStatus(this.composition.readStorageStatus.conduct());
  }
}

export class ConfigureTeamStorageUseCase implements ConfigureTeamStorage {
  constructor(private readonly composition: TeamStorageCompositionDescriptor) {}

  async conduct(input: ConfigureTeamStorageInput): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.composition.configureStorage.conduct(input));
  }
}

export class TestTeamStorageUseCase implements TestTeamStorage {
  constructor(private readonly composition: TeamStorageCompositionDescriptor) {}

  async conduct(input: TestTeamStorageInput): Promise<StorageTestResultDto> {
    const result = await this.composition.testStorage.conduct(input);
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
  constructor(private readonly composition: TeamStorageCompositionDescriptor) {}

  async conduct(adapter: StorageAdapterKind): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.composition.switchStorage.conduct(adapter));
  }
}

export class ReloadTeamStorageUseCase implements ReloadTeamStorage {
  constructor(private readonly composition: TeamStorageCompositionDescriptor) {}

  async conduct(): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.composition.reloadStorage.conduct());
  }
}

export class ReadTeamBootstrapUseCase implements ReadTeamBootstrap {
  constructor(private readonly session: TeamBootstrapReader) {}

  conduct(): TeamBootstrapResult {
    return this.session.bootstrap ?? {
      ok: false,
      diagnostics: [{ code: 'bootstrap.missing_active_team_id' }],
    };
  }
}
