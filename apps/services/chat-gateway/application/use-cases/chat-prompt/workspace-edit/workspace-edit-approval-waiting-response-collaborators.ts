import type {
  ChatPromptClientConnectionPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  ApprovalRequests,
} from '../prompt-run/collaboration/prompt-run-approval-collaborations.js';
import type {
  ApprovalRequestTracePublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  SubAgentRunTraceCollaboration,
} from '../../../ports/outbound/run/run-state-collaboration.js';
import {
  gatewayReferenceId,
} from '../support/gateway-reference-id.js';

export interface WorkspaceEditApprovalIdGenerator {
  (): string;
}

export interface WorkspaceEditApprovalTimestampProvider {
  (): number;
}

export interface WorkspaceEditApprovalWaitingResponseContext {
  readonly client: ChatPromptClientConnectionPort;
  readonly approvals: ApprovalRequests;
  readonly runs: SubAgentRunTraceCollaboration;
  readonly clientPublisher: ApprovalRequestTracePublisher;
  readonly approvalId: WorkspaceEditApprovalIdGenerator;
  readonly now: WorkspaceEditApprovalTimestampProvider;
}

export interface WorkspaceEditApprovalWaitingResponseContextInput {
  readonly client: ChatPromptClientConnectionPort;
  readonly approvals: ApprovalRequests;
  readonly runs: SubAgentRunTraceCollaboration;
  readonly clientPublisher: ApprovalRequestTracePublisher;
  readonly approvalId?: WorkspaceEditApprovalIdGenerator;
  readonly now?: WorkspaceEditApprovalTimestampProvider;
}

const workspaceEditApprovalId = (): string =>
  gatewayReferenceId('approval');

export const createWorkspaceEditApprovalWaitingResponseContext = (
  input: WorkspaceEditApprovalWaitingResponseContextInput,
): WorkspaceEditApprovalWaitingResponseContext => ({
  client: input.client,
  approvals: input.approvals,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  approvalId: input.approvalId ?? workspaceEditApprovalId,
  now: input.now ?? Date.now,
});
