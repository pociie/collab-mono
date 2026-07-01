import type {
  TeamAgentSettingsDto,
} from '../../read-model.js';
import type {
  TeamStorageAdapterKind,
} from '../../inbound.js';
import { TeamObsidianAdapter } from '../../adapters/outbound/obsidian/team-obsidian.adapter.js';

export interface TeamAgentSettingsStore {
  loadAgentSettings(): Promise<{
    entries: TeamAgentSettingsDto['entries'];
    declarations: TeamAgentSettingsDto['declarations'];
    modelProviders: TeamAgentSettingsDto['modelProviders'];
    defaultModel: TeamAgentSettingsDto['defaultModel'];
  }>;
  writeAgentSettings(teamId: string, dto: TeamAgentSettingsDto): Promise<void>;
}

export function createTeamAgentSettingsStore(config: {
  adapter?: TeamStorageAdapterKind;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}): TeamAgentSettingsStore | undefined {
  if (config.adapter !== 'obsidian') return undefined;
  return new TeamObsidianAdapter(
    config.obsidianApiUrl ?? '',
    config.obsidianApiKey ?? '',
  );
}
