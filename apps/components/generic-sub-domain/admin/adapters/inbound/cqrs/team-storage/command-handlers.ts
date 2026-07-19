import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  CONFIGURE_TEAM_STORAGE,
  RELOAD_TEAM_STORAGE,
  SWITCH_TEAM_STORAGE,
  TEST_TEAM_STORAGE,
  type ConfigureTeamStorage,
  type ReloadTeamStorage,
  type SwitchTeamStorage,
  type TestTeamStorage,
} from '../../../../composition/team-storage/team-storage.tokens.js';
import {
  ConfigureTeamStorageCommand,
  ReloadTeamStorageCommand,
  SwitchTeamStorageCommand,
  TestTeamStorageCommand,
} from './commands.js';

@CommandHandler(SwitchTeamStorageCommand)
export class SwitchTeamStorageHandler implements ICommandHandler<SwitchTeamStorageCommand> {
  constructor(
    @Inject(SWITCH_TEAM_STORAGE)
    private readonly switchTeamStorage: SwitchTeamStorage,
  ) {}
  execute(command: SwitchTeamStorageCommand) {
    return this.switchTeamStorage.conduct(command.adapter);
  }
}

@CommandHandler(ConfigureTeamStorageCommand)
export class ConfigureTeamStorageHandler implements ICommandHandler<ConfigureTeamStorageCommand> {
  constructor(
    @Inject(CONFIGURE_TEAM_STORAGE)
    private readonly configureTeamStorage: ConfigureTeamStorage,
  ) {}
  execute(command: ConfigureTeamStorageCommand) {
    return this.configureTeamStorage.conduct(command.input);
  }
}

@CommandHandler(TestTeamStorageCommand)
export class TestTeamStorageHandler implements ICommandHandler<TestTeamStorageCommand> {
  constructor(
    @Inject(TEST_TEAM_STORAGE)
    private readonly testTeamStorage: TestTeamStorage,
  ) {}
  execute(command: TestTeamStorageCommand) {
    return this.testTeamStorage.conduct(command.input);
  }
}

@CommandHandler(ReloadTeamStorageCommand)
export class ReloadTeamStorageHandler implements ICommandHandler<ReloadTeamStorageCommand> {
  constructor(
    @Inject(RELOAD_TEAM_STORAGE)
    private readonly reloadTeamStorage: ReloadTeamStorage,
  ) {}
  execute() {
    return this.reloadTeamStorage.conduct();
  }
}

export const teamStorageCommandHandlers = [
  SwitchTeamStorageHandler,
  ConfigureTeamStorageHandler,
  TestTeamStorageHandler,
  ReloadTeamStorageHandler,
];
