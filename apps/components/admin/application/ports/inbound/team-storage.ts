import type {
  StorageAdapterKind,
  StorageEndpointStatusDto,
  StorageTestResultDto,
} from '../../../read-model.js';
import type {
  ConfigureTeamStorageInput,
  TestTeamStorageInput,
} from '@collab/feature-team-collaboration/inbound';

export type {
  ConfigureTeamStorageInput,
  TestTeamStorageInput,
} from '@collab/feature-team-collaboration/inbound';

export interface ReadTeamStorageStatus {
  conduct(): StorageEndpointStatusDto;
}

export interface ConfigureTeamStorage {
  conduct(input: ConfigureTeamStorageInput): Promise<StorageEndpointStatusDto>;
}

export interface TestTeamStorage {
  conduct(input: TestTeamStorageInput): Promise<StorageTestResultDto>;
}

export interface SwitchTeamStorage {
  conduct(adapter: StorageAdapterKind): Promise<StorageEndpointStatusDto>;
}

export interface ReloadTeamStorage {
  conduct(): Promise<StorageEndpointStatusDto>;
}
