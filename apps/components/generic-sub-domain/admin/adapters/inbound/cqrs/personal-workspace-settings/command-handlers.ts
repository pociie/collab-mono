import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { PersonalSettingsService } from '../../../outbound/personal-settings/personal-settings.service.js';
import {
  LIST_TEAM_STORE_RECORDS,
  type ListTeamStoreRecords,
} from '../../../../composition/team-read-model/team-read-model.tokens.js';
import { UpdatePersonalAgentSettingsCommand, UpdatePersonalSettingsCommand } from './commands.js';

@CommandHandler(UpdatePersonalSettingsCommand)
export class UpdatePersonalSettingsHandler implements ICommandHandler<UpdatePersonalSettingsCommand> {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
    @Inject(LIST_TEAM_STORE_RECORDS)
    private readonly listTeamStoreRecords: ListTeamStoreRecords,
  ) {}
  async execute(command: UpdatePersonalSettingsCommand) {
    const allTeams = await this.listTeamStoreRecords.conduct();
    return this.personalSettings.update(command.input, allTeams);
  }
}

@CommandHandler(UpdatePersonalAgentSettingsCommand)
export class UpdatePersonalAgentSettingsHandler implements ICommandHandler<UpdatePersonalAgentSettingsCommand> {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
  ) {}
  execute(command: UpdatePersonalAgentSettingsCommand) {
    return this.personalSettings.updateAgentSettings(command.input);
  }
}

export const personalWorkspaceSettingsCommandHandlers = [
  UpdatePersonalSettingsHandler,
  UpdatePersonalAgentSettingsHandler,
];
