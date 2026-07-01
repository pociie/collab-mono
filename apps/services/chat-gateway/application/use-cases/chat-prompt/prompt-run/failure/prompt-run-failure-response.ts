import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import {
  friendlyAIErrorMessage,
} from '../../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';

import {
  PromptRunFailureResolution,
} from './prompt-run-failure-resolution.js';
import {
  createPromptRunFailureResponseContext,
  type PromptRunFailureResponseContext,
  type PromptRunFailureResponseContextInput,
} from './prompt-run-failure-response-collaborators.js';

export type {
  PromptRunFailureClock,
  PromptRunFailureResponseContext,
  PromptRunFailureResponseContextInput,
} from './prompt-run-failure-response-collaborators.js';

export interface PromptRunFailureResponseSnapshot {
  readonly message: string;
  readonly subAgentRun?: SubAgentRun;
  readonly orchestratorRun?: OrchestratorRun;
}

export interface PromptRunFailurePublication {
  readonly client: ChatPromptClientPort;
  readonly error: unknown;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly subAgentRun?: SubAgentRun;
  readonly orchestratorRun?: OrchestratorRun;
  readonly completedAt?: number;
}

export class PromptRunFailureResponse {
  private constructor(private readonly context: PromptRunFailureResponseContext) {}

  static from(input: PromptRunFailureResponseContextInput): PromptRunFailureResponse {
    return new PromptRunFailureResponse(
      createPromptRunFailureResponseContext(input),
    );
  }

  publish(input: PromptRunFailurePublication): PromptRunFailureResponseSnapshot {
    const message = friendlyAIErrorMessage(input.error);
    const completedAt = input.completedAt ?? this.context.clock.now();
    const resolution = PromptRunFailureResolution.from({
      client: input.client,
      runs: this.context.runs,
    }).resolve({
      message,
      subAgentRun: input.subAgentRun,
      orchestratorRun: input.orchestratorRun,
      completedAt,
    });

    this.context.clientPublisher.replyError(input.client, {
      message,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
    return {
      message,
      subAgentRun: resolution.subAgentRun,
      orchestratorRun: resolution.orchestratorRun,
    };
  }
}
