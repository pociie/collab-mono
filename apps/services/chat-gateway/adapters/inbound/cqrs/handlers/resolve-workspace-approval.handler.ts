import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type {
  WorkspaceEditApprovalResolution,
} from '../../../../domain/prompt-run/index.js';
import {
  RESOLVE_WORKSPACE_APPROVAL_REQUEST,
  type ResolveWorkspaceApprovalRequest,
} from '../../../../application/ports/inbound/workspace-approval-resolution-request-ports.js';
import { ResolveWorkspaceApprovalCommand } from '../commands/resolve-workspace-approval.command.js';

@CommandHandler(ResolveWorkspaceApprovalCommand)
export class ResolveWorkspaceApprovalHandler implements ICommandHandler<ResolveWorkspaceApprovalCommand> {
  constructor(
    @Inject(RESOLVE_WORKSPACE_APPROVAL_REQUEST)
    private readonly resolutionRequests: ResolveWorkspaceApprovalRequest,
  ) {}

  async execute(command: ResolveWorkspaceApprovalCommand): Promise<WorkspaceEditApprovalResolution> {
    return this.resolutionRequests.resolve(command.input);
  }
}
