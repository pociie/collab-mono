import type { Provider } from '@nestjs/common';
import { CommandBus, EventBus } from '@nestjs/cqrs';
import { ResolveWorkspaceApprovalCommand } from '../adapters/inbound/cqrs/commands/resolve-workspace-approval.command.js';
import {
  WorkspaceApprovalAcceptedEvent,
  WorkspaceApprovalRejectedEvent,
} from '../adapters/inbound/cqrs/events/workspace-approval-resolved.event.js';
import type {
  ResolveCoordinationApproval,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  RESOLVE_COORDINATION_APPROVAL,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  WorkspaceApprovalResolutionRequestWorkflowService,
  type WorkspaceApprovalResolutionEvents,
} from '../application/use-cases/approvals/resolution/workspace-approval-resolution-request-workflow.service.js';
import {
  RESOLVE_WORKSPACE_APPROVAL_REQUEST,
} from '../application/ports/inbound/workspace-approval-resolution-request-ports.js';
import {
  WORKSPACE_APPROVAL_RESOLUTION_REQUESTER,
  type WorkspaceApprovalResolutionRequester,
} from '../application/ports/outbound/approval/workspace-approval-resolution-requester.js';
import type {
  WorkspaceEditApprovalResolutionCommand,
} from '../domain/prompt-run/index.js';
import {
  WorkspaceApprovalResolutionWorkflowService,
  type WorkspaceApprovalConclusionApplier,
} from '../application/use-cases/approvals/resolution/workspace-approval-resolution-workflow.service.js';
import { ApprovalRegistryService } from '../application/use-cases/approvals/registry/approval-registry.service.js';
import { WorkspaceApprovalWorkflowService } from '../application/use-cases/approvals/workflow/workspace-approval-workflow.service.js';
export const createWorkspaceApprovalResolutionRequester = (
  commandBus: CommandBus,
): WorkspaceApprovalResolutionRequester => ({
  resolve: (request: WorkspaceEditApprovalResolutionCommand) =>
    commandBus.execute(new ResolveWorkspaceApprovalCommand(request)),
});

export const createWorkspaceApprovalResolutionEvents = (
  eventBus: EventBus,
): WorkspaceApprovalResolutionEvents => ({
  accepted: input => {
    eventBus.publish(new WorkspaceApprovalAcceptedEvent(input));
  },
  rejected: input => {
    eventBus.publish(new WorkspaceApprovalRejectedEvent(input));
  },
});

export const WORKSPACE_APPROVAL_RESOLUTION_PROVIDERS: Provider[] = [
  {
    provide: WORKSPACE_APPROVAL_RESOLUTION_REQUESTER,
    inject: [CommandBus],
    useFactory: createWorkspaceApprovalResolutionRequester,
  },
  {
    provide: WorkspaceApprovalResolutionRequestWorkflowService,
    inject: [ApprovalRegistryService, RESOLVE_COORDINATION_APPROVAL, EventBus],
    useFactory: (
      approvals: ApprovalRegistryService,
      resolveCoordinationApproval: ResolveCoordinationApproval,
      eventBus: EventBus,
    ) => new WorkspaceApprovalResolutionRequestWorkflowService(
      approvals,
      {
        settle: input => resolveCoordinationApproval.conduct(input),
      },
      createWorkspaceApprovalResolutionEvents(eventBus),
    ),
  },
  {
    provide: RESOLVE_WORKSPACE_APPROVAL_REQUEST,
    useExisting: WorkspaceApprovalResolutionRequestWorkflowService,
  },
  {
    provide: WorkspaceApprovalResolutionWorkflowService,
    inject: [WorkspaceApprovalWorkflowService],
    useFactory: (workspaceApprovals: WorkspaceApprovalConclusionApplier) =>
      new WorkspaceApprovalResolutionWorkflowService(workspaceApprovals),
  },
];
