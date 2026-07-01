import type {
  ReplyErrorPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RunFailureCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';
import {
  type PromptRunFailurePublication,
  type PromptRunFailureResponseSnapshot,
  PromptRunFailureResponse,
} from '../failure/prompt-run-failure-response.js';

export interface PromptRunFailureCollaborationInput {
  readonly runs: RunFailureCollaboration;
  readonly clientPublisher: ReplyErrorPublisher;
}

export class PromptRunFailureCollaboration {
  private constructor(private readonly response: PromptRunFailureResponse) {}

  static from(input: PromptRunFailureCollaborationInput): PromptRunFailureCollaboration {
    return new PromptRunFailureCollaboration(PromptRunFailureResponse.from({
      runs: input.runs,
      clientPublisher: input.clientPublisher,
    }));
  }

  publish(input: PromptRunFailurePublication): PromptRunFailureResponseSnapshot {
    return this.response.publish(input);
  }
}
