import {
  PromptRunPreExecutionInterruptionResponse,
  type PromptRunPreExecutionInterruptionResponseDependencies,
  type PublishPromptRunPreExecutionInterruptionInput,
  type PreExecutionInterruptionResolutionResult,
} from '../pre-execution/prompt-run-pre-execution-interruption-response.js';

export interface ModelReplyPreExecutionInterruptionPublisher {
  publish(
    input: PublishPromptRunPreExecutionInterruptionInput,
  ): Promise<PreExecutionInterruptionResolutionResult>;
}

export interface ModelReplyPreExecutionInterruptionResponseContext {
  readonly response: ModelReplyPreExecutionInterruptionPublisher;
}

export interface ModelReplyPreExecutionInterruptionResponseContextInput
  extends PromptRunPreExecutionInterruptionResponseDependencies {
  readonly response?: ModelReplyPreExecutionInterruptionPublisher;
}

export const createModelReplyPreExecutionInterruptionResponseContext = (
  input: ModelReplyPreExecutionInterruptionResponseContextInput,
): ModelReplyPreExecutionInterruptionResponseContext => ({
  response: input.response ?? PromptRunPreExecutionInterruptionResponse.from(input),
});
