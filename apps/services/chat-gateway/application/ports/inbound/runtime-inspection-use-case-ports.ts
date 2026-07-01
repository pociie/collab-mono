import type {
  ChatPromptClientPort,
} from '../client/chat-client-port.js';

export const INSPECT_RUNTIME = Symbol('INSPECT_RUNTIME');

export interface InspectRuntime {
  publishStatus(client: ChatPromptClientPort): void;
  publishInspection(client: ChatPromptClientPort): void;
}
