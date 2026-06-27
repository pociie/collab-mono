import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import { ChatSocketEmitterService } from '../../../outbound/socket/chat-socket-emitter.service.js';
import {
  WorkspaceApprovalAcceptedEvent,
  WorkspaceApprovalRejectedEvent,
} from '../events/workspace-approval-resolved.event.js';

@EventsHandler(WorkspaceApprovalAcceptedEvent)
export class WorkspaceApprovalAcceptedHandler implements IEventHandler<WorkspaceApprovalAcceptedEvent> {
  constructor(private readonly sockets: ChatSocketEmitterService) {}

  handle(event: WorkspaceApprovalAcceptedEvent): void {
    this.sockets.emitToSocket(event.payload.pending.socketId, 'approval_updated', {
      approval: event.payload.approval,
    });
  }
}

@EventsHandler(WorkspaceApprovalRejectedEvent)
export class WorkspaceApprovalRejectedHandler implements IEventHandler<WorkspaceApprovalRejectedEvent> {
  constructor(private readonly sockets: ChatSocketEmitterService) {}

  handle(event: WorkspaceApprovalRejectedEvent): void {
    this.sockets.emitToSocket(event.payload.pending.socketId, 'approval_updated', {
      approval: event.payload.approval,
    });
  }
}
