import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  ReplyCompletionPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  OrchestratorRunCompletionCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';

export interface PromptRunFinalAnswerTimestampProvider {
  (): number;
}

export interface PromptRunFinalAnswerResponseCompletionContext {
  readonly client: ChatPromptClientPort;
  readonly runs: OrchestratorRunCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly now: PromptRunFinalAnswerTimestampProvider;
}

export interface PromptRunFinalAnswerResponseCompletionContextInput {
  readonly client: ChatPromptClientPort;
  readonly runs: OrchestratorRunCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly now?: PromptRunFinalAnswerTimestampProvider;
}

export const createPromptRunFinalAnswerResponseCompletionContext = (
  input: PromptRunFinalAnswerResponseCompletionContextInput,
): PromptRunFinalAnswerResponseCompletionContext => ({
  client: input.client,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  now: input.now ?? Date.now,
});
