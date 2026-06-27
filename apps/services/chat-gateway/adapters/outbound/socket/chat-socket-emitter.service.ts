import { Injectable } from '@nestjs/common';
import type { Socket } from 'socket.io';

@Injectable()
export class ChatSocketEmitterService {
  private readonly sockets = new Map<string, Socket>();

  register(socket: Socket): void {
    this.sockets.set(socket.id, socket);
  }

  unregister(socketId: string): void {
    this.sockets.delete(socketId);
  }

  emitToSocket(socketId: string, event: string, payload: unknown): void {
    this.sockets.get(socketId)?.emit(event, payload);
  }
}
