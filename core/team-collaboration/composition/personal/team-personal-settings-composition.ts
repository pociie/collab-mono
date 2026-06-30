import { LocalPersonalSettingsAdapter } from '../../adapters/outbound/obsidian/local-personal-settings.adapter.js';
import type {
  CollabPersonalSettings,
} from '../../adapters/outbound/storage/team-contracts.js';

export type {
  CollabPersonalSettings,
};

export interface TeamPersonalSettingsStore {
  readAll(): Promise<CollabPersonalSettings[]>;
  writeAll(settings: CollabPersonalSettings[]): Promise<void>;
}

export function createTeamPersonalSettingsStore(config: {
  readonly obsidianConfigured: boolean;
  readonly obsidianApiUrl: string;
  readonly obsidianApiKey: string;
}): TeamPersonalSettingsStore {
  return new LocalPersonalSettingsAdapter(config);
}
