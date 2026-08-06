import type { ChatPromptClientPort } from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';

import type { PromptRouteAnswerTargetSource } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunRouteExecutionHandoff } from '../route/prompt-run-route-execution-handoff.js';
import {
  createPromptRunPreparedRouteExecutionContext,
  type PromptRunPreparedRouteExecutionContext,
  type PromptRunPreparedRouteExecutionContextInput,
} from './prompt-run-prepared-route-execution-collaborators.js';

export type {
  PromptRunPreparedRouteExecutionContext,
  PromptRunPreparedRouteExecutionContextInput,
  PromptRunRouteAnswerer,
  PromptRunStartedPublisher,
} from './prompt-run-prepared-route-execution-collaborators.js';

export class PromptRunPreparedRouteExecution {
  private constructor(private readonly context: PromptRunPreparedRouteExecutionContext) {}

  static from(input: PromptRunPreparedRouteExecutionContextInput): PromptRunPreparedRouteExecution {
    return new PromptRunPreparedRouteExecution(createPromptRunPreparedRouteExecutionContext(input));
  }

  async start(input: PromptRunExecutionStart): Promise<void> {
    this.context.startedResponse.publish({
      client: input.client,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });

    await this.context.routeAnswering.answer({
      promptRoute: input.promptRoute,
      routeExecutionHandoff: input.routeExecutionHandoff,
      cancellationSignal: input.cancellationSignal,
    });
  }
}

export interface PromptRunExecutionStart {
  readonly client: ChatPromptClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly promptRoute: PromptRouteAnswerTargetSource;
  readonly routeExecutionHandoff: PromptRunRouteExecutionHandoff;
  readonly cancellationSignal?: AbortSignal;
}
