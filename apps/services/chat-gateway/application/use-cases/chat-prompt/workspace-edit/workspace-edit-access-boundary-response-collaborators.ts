import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  ReplyStreamPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunGateSettlementCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';

export interface WorkspaceEditAccessBoundaryTimestampProvider {
  (): number;
}

export interface WorkspaceEditAccessBoundaryResponseContext {
  readonly client: ChatPromptClientPort;
  readonly runs: RunGateSettlementCollaboration;
  readonly clientPublisher: ReplyStreamPublisher;
  readonly now: WorkspaceEditAccessBoundaryTimestampProvider;
}

export interface WorkspaceEditAccessBoundaryResponseContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: RunGateSettlementCollaboration;
  readonly clientPublisher: ReplyStreamPublisher;
  readonly now?: WorkspaceEditAccessBoundaryTimestampProvider;
}

export const createWorkspaceEditAccessBoundaryResponseContext = (
  input: WorkspaceEditAccessBoundaryResponseContextInput,
): WorkspaceEditAccessBoundaryResponseContext => ({
  client: input.client,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  now: input.now ?? Date.now,
});
