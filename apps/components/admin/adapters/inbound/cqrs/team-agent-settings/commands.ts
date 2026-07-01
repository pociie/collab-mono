import type { TeamAgentSettingsDto } from '@collab/app-team-api';

export class UpdateTeamAgentSettingsCommand {
  constructor(readonly input: { teamId: string; patch: Partial<TeamAgentSettingsDto> }) {}
}
