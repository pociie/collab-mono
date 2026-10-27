import {
  createPromptRunPreExecutionInterruptionResponseContext,
  type PromptRunPreExecutionInterruptionResponseContext,
  type PromptRunPreExecutionInterruptionResponseDependencies,
  type PublishPromptRunPreExecutionInterruptionInput,
  type PreExecutionInterruptionResolutionResult,
} from './prompt-run-pre-execution-interruption-response-collaborators.js';

export type {
  PreExecutionInterruptionResolver,
  PromptRunPreExecutionInterruptionPublisher,
  PromptRunPreExecutionInterruptionResponseContext,
  PromptRunPreExecutionInterruptionResponseDependencies,
  PublishPromptRunPreExecutionInterruptionInput,
  PreExecutionInterruptionResolutionResult,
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

  publish(
    input: PublishPromptRunPreExecutionInterruptionInput,
  ): Promise<PreExecutionInterruptionResolutionResult> {
    return this.context.resolveInterruption({
      runNegotiationSession: this.context.runNegotiationSession,
      negotiations: this.context.negotiations,
      runs: this.context.runs,
      clientPublisher: this.context.clientPublisher,
      contextRequiredWorkflow: this.context.contextRequiredWorkflow,
      client: this.context.client,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      orchestratorRun: input.orchestratorRun,
      subAgentRun: input.subAgentRun,
      interruption: input.interruption,
      instructionContext: input.instructionContext,
    });
  }
}
