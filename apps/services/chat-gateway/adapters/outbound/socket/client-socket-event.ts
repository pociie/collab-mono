import type {
  ChatPromptClientPort,
} from '../../../application/ports/client/chat-client-port.js';

export interface ClientSocketEvent {
  readonly event: string;
  readonly payload: unknown;
}

export const emitClientSocketEvent = (
  client: ChatPromptClientPort,
  socketEvent: ClientSocketEvent,
): void => {
  client.emit(socketEvent.event, socketEvent.payload);
};
