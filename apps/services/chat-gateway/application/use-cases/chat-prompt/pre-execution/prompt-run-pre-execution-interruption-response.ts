import {
  createPromptRunPreExecutionInterruptionResponseContext,
  type PromptRunPreExecutionInterruptionResponseContext,
  type PromptRunPreExecutionInterruptionResponseDependencies,
  type PublishPromptRunPreExecutionInterruptionInput,
} from './prompt-run-pre-execution-interruption-response-collaborators.js';

export type {
  PreExecutionInterruptionResolver,
  PromptRunPreExecutionInterruptionPublisher,
  PromptRunPreExecutionInterruptionResponseContext,
  PromptRunPreExecutionInterruptionResponseDependencies,
  PublishPromptRunPreExecutionInterruptionInput,
} from './prompt-run-pre-execution-interruption-response-collaborators.js';

export class PromptRunPreExecutionInterruptionResponse {
  private constructor(private readonly context: PromptRunPreExecutionInterruptionResponseContext) {}

  static from(
    input: PromptRunPreExecutionInterruptionResponseDependencies,
  ): PromptRunPreExecutionInterruptionResponse {
    return new PromptRunPreExecutionInterruptionResponse(
      createPromptRunPreExecutionInterruptionResponseContext(input),
    );
  }

  publish(input: PublishPromptRunPreExecutionInterruptionInput): void {
    this.context.resolveInterruption({
      runNegotiationSession: this.context.runNegotiationSession,
      negotiations: this.context.negotiations,
      runs: this.context.runs,
      clientPublisher: this.context.clientPublisher,
      client: this.context.client,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      orchestratorRun: input.orchestratorRun,
      subAgentRun: input.subAgentRun,
      interruption: input.interruption,
    });
  }
}
