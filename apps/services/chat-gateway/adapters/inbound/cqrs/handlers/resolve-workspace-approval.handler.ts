import { Inject } from '@nestjs/common';
import type { ResolveCoordinationApproval } from '@collab/feature-conversation';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import { ApprovalRegistryService, type ApprovalResolution } from '../../../../application/use-cases/approvals/approval-registry.service.js';
import { RESOLVE_COORDINATION_APPROVAL } from '../../../../composition/chat-gateway.tokens.js';
import { ResolveWorkspaceApprovalCommand } from '../commands/resolve-workspace-approval.command.js';
import {
  WorkspaceApprovalAcceptedEvent,
  WorkspaceApprovalRejectedEvent,
} from '../events/workspace-approval-resolved.event.js';

@CommandHandler(ResolveWorkspaceApprovalCommand)
export class ResolveWorkspaceApprovalHandler implements ICommandHandler<ResolveWorkspaceApprovalCommand> {
  constructor(
    private readonly approvals: ApprovalRegistryService,
    private readonly eventBus: EventBus,
    @Inject(RESOLVE_COORDINATION_APPROVAL)
    private readonly resolveCoordinationApproval: ResolveCoordinationApproval,
  ) {}

  async execute(command: ResolveWorkspaceApprovalCommand): Promise<ApprovalResolution> {
    const pending = this.approvals.getPendingWorkspaceApproval(command.input.approvalId);
    const decision = pending
      ? this.resolveCoordinationApproval.conduct({
          approvalId: command.input.approvalId,
          executionId: pending.approval.subAgentRunId,
          approved: command.input.approved,
          settledAt: new Date(command.input.resolvedAt),
        })
      : undefined;
    const resolution = this.approvals.resolveWorkspaceApproval(command.input);
    if (resolution.outcome === 'accepted') {
      if (!decision || decision.kind !== 'coordination_resolved') return resolution;
      this.eventBus.publish(new WorkspaceApprovalAcceptedEvent({
        approval: resolution.approval,
        pending: resolution.pending,
        decision,
      }));
    }
    if (resolution.outcome === 'rejected') {
      if (!decision || decision.kind !== 'coordination_rejected') return resolution;
      this.eventBus.publish(new WorkspaceApprovalRejectedEvent({
        approval: resolution.approval,
        pending: resolution.pending,
        decision,
      }));
    }
    return resolution;
  }
}
