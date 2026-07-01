import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';

import {
  createPromptRunStartedResponseContext,
  type PromptRunStartedResponseContext,
  type PromptRunStartedResponseContextInput,
} from './prompt-run-started-response-collaborators.js';

export type {
  PromptRunStartedResponseContext,
  PromptRunStartedResponseContextInput,
} from './prompt-run-started-response-collaborators.js';

export class PromptRunStartedResponse {
  private constructor(private readonly context: PromptRunStartedResponseContext) {}

  static from(input: PromptRunStartedResponseContextInput): PromptRunStartedResponse {
    return new PromptRunStartedResponse(
      createPromptRunStartedResponseContext(input),
    );
  }

  publish(input: PromptRunStartedResponseInput): void {
    this.context.clientPublisher.replyStarted(input.client, {
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      startedAt: this.context.now(),
    });
  }
}

export interface PromptRunStartedResponseInput {
    readonly client: ChatPromptClientPort;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
}
