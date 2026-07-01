import { Inject } from '@nestjs/common';
import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import {
  CHAT_CLIENT_REGISTRY,
  type ChatClientRegistry,
} from '../../../../application/ports/client/chat-client-registry.js';
import {
  WorkspaceApprovalAcceptedEvent,
  WorkspaceApprovalRejectedEvent,
} from '../events/workspace-approval-resolved.event.js';

@EventsHandler(WorkspaceApprovalAcceptedEvent)
export class WorkspaceApprovalAcceptedHandler implements IEventHandler<WorkspaceApprovalAcceptedEvent> {
  constructor(
    @Inject(CHAT_CLIENT_REGISTRY)
    private readonly sockets: ChatClientRegistry,
  ) {}

  handle(event: WorkspaceApprovalAcceptedEvent): void {
    this.sockets.approvalUpdated(event.payload.pending.socketId, event.payload.approval);
  }
}

@EventsHandler(WorkspaceApprovalRejectedEvent)
export class WorkspaceApprovalRejectedHandler implements IEventHandler<WorkspaceApprovalRejectedEvent> {
  constructor(
    @Inject(CHAT_CLIENT_REGISTRY)
    private readonly sockets: ChatClientRegistry,
  ) {}

  handle(event: WorkspaceApprovalRejectedEvent): void {
    this.sockets.approvalUpdated(event.payload.pending.socketId, event.payload.approval);
  }
}
