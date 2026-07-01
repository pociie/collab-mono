import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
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
import type {
  PromptRunFinalAnswerDecision,
} from '../../../../domain/prompt-run/index.js';
import {
  RuntimeTextResponseCompletion,
  type RuntimeTextCompletionInput,
} from '../runtime-text/runtime-text-response-completion.js';
import {
  PromptRunFinalAnswerResponseCompletion,
} from '../prompt-run/response/prompt-run-final-answer-response-completion.js';

export interface ModelReplySubAgentCompleter {
  complete(input: RuntimeTextCompletionInput): SubAgentRun;
}

export interface ModelReplyFinalAnswerCompleter {
  complete(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly reply: string;
    readonly decision?: PromptRunFinalAnswerDecision;
    readonly completedAt?: number;
  }): void;
}

export interface ModelReplyResponseCompletionContext {
  readonly client: ChatPromptClientPort;
  readonly runs: ModelReplyCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
  readonly subAgentCompletion: ModelReplySubAgentCompleter;
  readonly finalAnswerCompletion: ModelReplyFinalAnswerCompleter;
}

export interface ModelReplyResponseCompletionContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: ModelReplyCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
  readonly subAgentCompletion?: ModelReplySubAgentCompleter;
  readonly finalAnswerCompletion?: ModelReplyFinalAnswerCompleter;
}

export const createModelReplyResponseCompletionContext = (
  input: ModelReplyResponseCompletionContextInput,
): ModelReplyResponseCompletionContext => ({
  client: input.client,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
  prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
  generateAgentReply: input.generateAgentReply,
  subAgentCompletion: input.subAgentCompletion ?? RuntimeTextResponseCompletion.from({
    client: input.client,
    runs: input.runs,
  }),
  finalAnswerCompletion: input.finalAnswerCompletion ?? PromptRunFinalAnswerResponseCompletion.from({
    client: input.client,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
  }),
});
