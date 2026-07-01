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
  MergeDynamicWorkflowConsensus,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunFinalAnswerDecision,
} from '../../../../domain/prompt-run/index.js';
import type {
  StatusReportCompletionCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import {
  RuntimeTextResponseCompletion,
  type RuntimeTextCompletionInput,
} from '../runtime-text/runtime-text-response-completion.js';
import {
  PromptRunFinalAnswerResponseCompletion,
} from '../prompt-run/response/prompt-run-final-answer-response-completion.js';

export interface StatusReportSubAgentCompleter {
  complete(input: RuntimeTextCompletionInput): SubAgentRun;
}

export interface StatusReportFinalAnswerCompleter {
  complete(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly reply: string;
    readonly decision?: PromptRunFinalAnswerDecision;
    readonly completedAt?: number;
  }): void;
}

export interface StatusReportCompletionContext {
  readonly client: ChatPromptClientPort;
  readonly runs: StatusReportCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly now: () => number;
  readonly subAgentCompletion: StatusReportSubAgentCompleter;
  readonly finalAnswerCompletion: StatusReportFinalAnswerCompleter;
}

export interface StatusReportCompletionContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: StatusReportCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly now?: () => number;
  readonly subAgentCompletion?: StatusReportSubAgentCompleter;
  readonly finalAnswerCompletion?: StatusReportFinalAnswerCompleter;
}

export const createStatusReportCompletionContext = (
  input: StatusReportCompletionContextInput,
): StatusReportCompletionContext => {
  const now = input.now ?? Date.now;
  return {
    client: input.client,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
    now,
    subAgentCompletion: input.subAgentCompletion ?? RuntimeTextResponseCompletion.from({
      client: input.client,
      runs: input.runs,
      now,
    }),
    finalAnswerCompletion: input.finalAnswerCompletion ?? PromptRunFinalAnswerResponseCompletion.from({
      client: input.client,
      runs: input.runs,
      clientPublisher: input.clientPublisher,
      now,
    }),
  };
};
