import type { TeamAgentSettingsDto } from '@collab/app-admin';

export class UpdateTeamAgentSettingsCommand {
  constructor(readonly input: { teamId: string; patch: Partial<TeamAgentSettingsDto> }) {}
}
