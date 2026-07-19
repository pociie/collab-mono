import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  completeModelReplyResponse,
  type CompleteModelReplyResponseInput,
} from './model-reply-response-completion.js';
import type {
  ReplyCompletionPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  GenerateAgentReply,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  ModelReplyCompletionCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';

export interface SettleModelResponseInput extends CompleteModelReplyResponseInput {
  readonly client: ChatPromptClientPort;
  readonly runs: ModelReplyCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
}

export async function settleModelResponse(
  input: SettleModelResponseInput,
): Promise<SubAgentRun> {
  return completeModelReplyResponse(input);
}
