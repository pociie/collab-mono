import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  CONFIGURE_WORKSPACE_STORAGE,
  RELOAD_WORKSPACE_STORAGE,
  SWITCH_WORKSPACE_STORAGE,
  TEST_WORKSPACE_STORAGE,
  type ConfigureWorkspaceStorage,
  type ReloadWorkspaceStorage,
  type SwitchWorkspaceStorage,
  type TestWorkspaceStorage,
} from '../../../../composition/workspace-storage/workspace-storage.tokens.js';
import {
  ConfigureWorkspaceStorageCommand,
  ReloadWorkspaceStorageCommand,
  SetWorkspaceStorageCommand,
  TestWorkspaceStorageCommand,
} from './commands.js';

@CommandHandler(SetWorkspaceStorageCommand)
export class SetWorkspaceStorageHandler implements ICommandHandler<SetWorkspaceStorageCommand> {
  constructor(
    @Inject(SWITCH_WORKSPACE_STORAGE)
    private readonly switchWorkspaceStorage: SwitchWorkspaceStorage,
  ) {}
  execute(command: SetWorkspaceStorageCommand) {
    return this.switchWorkspaceStorage.conduct(command.adapter);
  }
}

@CommandHandler(ConfigureWorkspaceStorageCommand)
export class ConfigureWorkspaceStorageHandler implements ICommandHandler<ConfigureWorkspaceStorageCommand> {
  constructor(
    @Inject(CONFIGURE_WORKSPACE_STORAGE)
    private readonly configureWorkspaceStorage: ConfigureWorkspaceStorage,
  ) {}
  execute(command: ConfigureWorkspaceStorageCommand) {
    return this.configureWorkspaceStorage.conduct(command.input);
  }
}

@CommandHandler(TestWorkspaceStorageCommand)
export class TestWorkspaceStorageHandler implements ICommandHandler<TestWorkspaceStorageCommand> {
  constructor(
    @Inject(TEST_WORKSPACE_STORAGE)
    private readonly testWorkspaceStorage: TestWorkspaceStorage,
  ) {}
  execute(command: TestWorkspaceStorageCommand) {
    return this.testWorkspaceStorage.conduct(command.input);
  }
}

@CommandHandler(ReloadWorkspaceStorageCommand)
export class ReloadWorkspaceStorageHandler implements ICommandHandler<ReloadWorkspaceStorageCommand> {
  constructor(
    @Inject(RELOAD_WORKSPACE_STORAGE)
    private readonly reloadWorkspaceStorage: ReloadWorkspaceStorage,
  ) {}
  execute() {
    return this.reloadWorkspaceStorage.conduct();
  }
}

export const workspaceStorageCommandHandlers = [
  SetWorkspaceStorageHandler,
  ConfigureWorkspaceStorageHandler,
  TestWorkspaceStorageHandler,
  ReloadWorkspaceStorageHandler,
];
