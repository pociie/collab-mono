import type {
  WorkspaceEditApprovalRequest,
} from '../../../domain/prompt-run/index.js';
import type {
  ChatPromptClientConnectionPort,
} from './chat-client-port.js';

export const CHAT_CLIENT_REGISTRY = Symbol('CHAT_CLIENT_REGISTRY');

export interface ChatClientRegistry {
  register(client: ChatPromptClientConnectionPort): void;
  unregister(clientId: string): void;
  approvalUpdated(clientId: string, approval: WorkspaceEditApprovalRequest): void;
}
