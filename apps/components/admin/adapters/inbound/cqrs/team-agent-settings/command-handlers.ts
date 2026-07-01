import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  UPDATE_TEAM_AGENT_SETTINGS,
  type UpdateTeamAgentSettings,
} from '../../../../composition/team-read-model/team-read-model.tokens.js';
import { UpdateTeamAgentSettingsCommand } from './commands.js';

@CommandHandler(UpdateTeamAgentSettingsCommand)
export class UpdateTeamAgentSettingsHandler implements ICommandHandler<UpdateTeamAgentSettingsCommand> {
  constructor(
    @Inject(UPDATE_TEAM_AGENT_SETTINGS)
    private readonly updateTeamAgentSettings: UpdateTeamAgentSettings,
  ) {}
  execute(command: UpdateTeamAgentSettingsCommand) {
    return this.updateTeamAgentSettings.conduct(command.input);
  }
}

export const teamAgentSettingsCommandHandlers = [
  UpdateTeamAgentSettingsHandler,
];
