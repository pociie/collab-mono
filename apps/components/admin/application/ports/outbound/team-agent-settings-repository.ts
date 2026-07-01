import type { TeamAgentSettingsDto } from '../../../read-model.js';

export interface TeamAgentSettingsRepository {
  read(teamId: string): Promise<TeamAgentSettingsDto>;
  write(dto: TeamAgentSettingsDto): Promise<void>;
}
