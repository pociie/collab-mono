import type { TeamAgentSettingsDto } from '@collab/app-team-api';
import type { TeamAgentSettingsRepository } from '../../ports/outbound/team-agent-settings-repository.js';
import type { ReadTeamAgentSettings } from '../../ports/inbound/read-team-agent-settings.js';
import type { UpdateTeamAgentSettings } from '../../ports/inbound/update-team-agent-settings.js';

export class ReadTeamAgentSettingsUseCase implements ReadTeamAgentSettings {
  constructor(private readonly agentSettings: TeamAgentSettingsRepository) {}

  conduct(input: { teamId: string }) {
    return this.agentSettings.read(input.teamId);
  }
}

export class UpdateTeamAgentSettingsUseCase implements UpdateTeamAgentSettings {
  constructor(private readonly agentSettings: TeamAgentSettingsRepository) {}

  async conduct(input: { teamId: string; patch: Partial<TeamAgentSettingsDto> }) {
    const current = await this.agentSettings.read(input.teamId);
    const merged: TeamAgentSettingsDto = {
      teamId: input.teamId,
      defaultModel: input.patch.defaultModel ?? current.defaultModel,
      modelProviders: input.patch.modelProviders ?? current.modelProviders,
      entries: input.patch.entries ?? current.entries,
      declarations: input.patch.declarations ?? current.declarations,
    };
    await this.agentSettings.write(merged);
    return merged;
  }
}
