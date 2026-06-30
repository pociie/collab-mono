import type { DevBootstrapResult } from '../../adapters/outbound/storage/dev-bootstrap.js';

export type {
  ConfigureTeamStorage,
  ConfigureTeamStorageInput,
  ReadTeamStorageStatus,
  ReloadTeamStorage,
  SwitchTeamStorage,
  TestTeamStorage,
  TestTeamStorageInput,
} from '../../application/ports/inbound/team-storage.js';

export interface ReadTeamBootstrap {
  conduct(): DevBootstrapResult;
}

export const READ_TEAM_STORAGE_STATUS = Symbol('READ_TEAM_STORAGE_STATUS');
export const CONFIGURE_TEAM_STORAGE = Symbol('CONFIGURE_TEAM_STORAGE');
export const TEST_TEAM_STORAGE = Symbol('TEST_TEAM_STORAGE');
export const SWITCH_TEAM_STORAGE = Symbol('SWITCH_TEAM_STORAGE');
export const RELOAD_TEAM_STORAGE = Symbol('RELOAD_TEAM_STORAGE');
export const READ_TEAM_BOOTSTRAP = Symbol('READ_TEAM_BOOTSTRAP');
export const TEAM_STORAGE_COMPOSITION = Symbol('TEAM_STORAGE_COMPOSITION');
