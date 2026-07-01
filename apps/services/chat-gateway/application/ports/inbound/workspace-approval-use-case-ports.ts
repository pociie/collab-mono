import type {
  ChatPromptClientPort,
} from '../client/chat-client-port.js';

export const RESOLVE_WORKSPACE_APPROVAL = Symbol('RESOLVE_WORKSPACE_APPROVAL');

export interface WorkspaceApprovalResolutionRequest {
  readonly approvalId: string;
  readonly approved: boolean;
}

export interface ResolveWorkspaceApproval {
  resolve(
    client: ChatPromptClientPort,
    request: WorkspaceApprovalResolutionRequest,
  ): Promise<void>;
}
