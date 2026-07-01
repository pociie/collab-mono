import type {
  ReplyStartedPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';

export interface PromptRunStartedTimestampProvider {
  (): number;
}

export interface PromptRunStartedResponseContext {
  readonly clientPublisher: ReplyStartedPublisher;
  readonly now: PromptRunStartedTimestampProvider;
}

export interface PromptRunStartedResponseContextInput {
  readonly clientPublisher: ReplyStartedPublisher;
  readonly now?: PromptRunStartedTimestampProvider;
}

export const createPromptRunStartedResponseContext = (
  input: PromptRunStartedResponseContextInput,
): PromptRunStartedResponseContext => ({
  clientPublisher: input.clientPublisher,
  now: input.now ?? Date.now,
});
