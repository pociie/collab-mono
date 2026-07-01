import { Injectable } from '@nestjs/common';
import type {
  WorkspaceEditApprovalRequest,
} from '../../../domain/prompt-run/index.js';
import type {
  ChatClientRegistry,
} from '../../../application/ports/client/chat-client-registry.js';
import type {
  ChatPromptClientConnectionPort,
} from '../../../application/ports/client/chat-client-port.js';

@Injectable()
export class ChatSocketEmitterService implements ChatClientRegistry {
  private readonly sockets = new Map<string, ChatPromptClientConnectionPort>();

  register(socket: ChatPromptClientConnectionPort): void {
    this.sockets.set(socket.id, socket);
    socket.emit('connected', { socketId: socket.id });
  }

  unregister(socketId: string): void {
    this.sockets.delete(socketId);
  }

  approvalUpdated(socketId: string, approval: WorkspaceEditApprovalRequest): void {
    this.sockets.get(socketId)?.emit('approval_updated', { approval });
  }
}
