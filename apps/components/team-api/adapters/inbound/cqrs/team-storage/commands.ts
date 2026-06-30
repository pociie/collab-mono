import type { StorageAdapterType } from '../../../outbound/storage/runtime-config/storage-config.service.js';
import type {
  ConfigureTeamStorageInput,
  TestTeamStorageInput,
} from '../../../../composition/team-storage/team-storage.tokens.js';

export class SwitchTeamStorageCommand {
  constructor(readonly adapter: StorageAdapterType) {}
}

export class ConfigureTeamStorageCommand {
  constructor(readonly input: ConfigureTeamStorageInput) {}
}

export class TestTeamStorageCommand {
  constructor(readonly input: TestTeamStorageInput) {}
}

export class ReloadTeamStorageCommand {}
