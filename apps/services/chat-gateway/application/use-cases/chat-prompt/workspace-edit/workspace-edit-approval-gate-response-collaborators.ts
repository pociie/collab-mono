import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  ReplyStreamPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunTransitionCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';

export interface WorkspaceEditApprovalGateTimestampProvider {
  (): number;
}

export interface WorkspaceEditApprovalGateResponseContext {
  readonly client: ChatPromptClientPort;
  readonly runs: RunTransitionCollaboration;
  readonly clientPublisher: ReplyStreamPublisher;
  readonly now: WorkspaceEditApprovalGateTimestampProvider;
}

export interface WorkspaceEditApprovalGateResponseContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: RunTransitionCollaboration;
  readonly clientPublisher: ReplyStreamPublisher;
  readonly now?: WorkspaceEditApprovalGateTimestampProvider;
}

export const createWorkspaceEditApprovalGateResponseContext = (
  input: WorkspaceEditApprovalGateResponseContextInput,
): WorkspaceEditApprovalGateResponseContext => ({
  client: input.client,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  now: input.now ?? Date.now,
});
