import type { TeamAgentSettingsDto } from '../../../read-model.js';

export interface UpdateTeamAgentSettingsInput {
  readonly teamId: string;
  readonly patch: Partial<TeamAgentSettingsDto>;
}

export interface UpdateTeamAgentSettings {
  conduct(input: UpdateTeamAgentSettingsInput): Promise<TeamAgentSettingsDto>;
}
