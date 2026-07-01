import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  CREATE_WORKSPACE_DOCUMENT,
  type CreateWorkspaceDocument,
} from '../../../../composition/workspace-storage/workspace-storage.tokens.js';
import { CreateWorkspaceDocumentCommand } from './commands.js';

@CommandHandler(CreateWorkspaceDocumentCommand)
export class CreateWorkspaceDocumentHandler implements ICommandHandler<CreateWorkspaceDocumentCommand> {
  constructor(
    @Inject(CREATE_WORKSPACE_DOCUMENT)
    private readonly createWorkspaceDocument: CreateWorkspaceDocument,
  ) {}
  execute(command: CreateWorkspaceDocumentCommand) {
    return this.createWorkspaceDocument.conduct(command.input);
  }
}

export const workspaceDocumentCommandHandlers = [
  CreateWorkspaceDocumentHandler,
];
