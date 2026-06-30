import type { TeamAgentSettingsDto } from '../../../read-model.js';

export interface ReadTeamAgentSettingsInput {
  readonly teamId: string;
}

export interface ReadTeamAgentSettings {
  conduct(input: ReadTeamAgentSettingsInput): Promise<TeamAgentSettingsDto>;
}
