import type {
  ReplyErrorPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunFailureCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';

export interface PromptRunFailureClock {
  now(): number;
}

export interface PromptRunFailureResponseContext {
  readonly runs: RunFailureCollaboration;
  readonly clientPublisher: ReplyErrorPublisher;
  readonly clock: PromptRunFailureClock;
}

export interface PromptRunFailureResponseContextInput {
  readonly runs: RunFailureCollaboration;
  readonly clientPublisher: ReplyErrorPublisher;
  readonly clock?: PromptRunFailureClock;
}

const systemPromptRunFailureClock: PromptRunFailureClock = {
  now: Date.now,
};

export const createPromptRunFailureResponseContext = (
  input: PromptRunFailureResponseContextInput,
): PromptRunFailureResponseContext => ({
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  clock: input.clock ?? systemPromptRunFailureClock,
});
