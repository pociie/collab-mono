import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  READ_TEAM_AGENT_SETTINGS,
  type ReadTeamAgentSettings,
} from '../../../../composition/team-read-model/team-read-model.tokens.js';
import { ReadTeamAgentSettingsQuery } from './queries.js';

@QueryHandler(ReadTeamAgentSettingsQuery)
export class ReadTeamAgentSettingsHandler implements IQueryHandler<ReadTeamAgentSettingsQuery> {
  constructor(
    @Inject(READ_TEAM_AGENT_SETTINGS)
    private readonly readAgentSettings: ReadTeamAgentSettings,
  ) {}
  execute(query: ReadTeamAgentSettingsQuery) {
    return this.readAgentSettings.conduct({ teamId: query.teamId });
  }
}

export const teamAgentSettingsQueryHandlers = [
  ReadTeamAgentSettingsHandler,
];
