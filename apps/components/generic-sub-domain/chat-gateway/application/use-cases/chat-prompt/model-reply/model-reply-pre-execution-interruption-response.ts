import type { PublishPromptRunPreExecutionInterruptionInput } from '../pre-execution/prompt-run-pre-execution-interruption-response.js';
import {
  createModelReplyPreExecutionInterruptionResponseContext,
  type ModelReplyPreExecutionInterruptionResponseContext,
  type ModelReplyPreExecutionInterruptionResponseContextInput,
} from './model-reply-pre-execution-interruption-response-collaborators.js';
import type { PreExecutionInterruptionResolutionResult } from '../pre-execution/prompt-run-pre-execution-interruption-response.js';

export type {
  ModelReplyPreExecutionInterruptionPublisher,
  ModelReplyPreExecutionInterruptionResponseContext,
  ModelReplyPreExecutionInterruptionResponseContextInput,
} from './model-reply-pre-execution-interruption-response-collaborators.js';

export interface ModelReplyPreExecutionInterruptionInput extends PublishPromptRunPreExecutionInterruptionInput {}

export class ModelReplyPreExecutionInterruptionResponse {
  private constructor(
    private readonly context: ModelReplyPreExecutionInterruptionResponseContext,
  ) {}

  static from(
    input: ModelReplyPreExecutionInterruptionResponseContextInput,
  ): ModelReplyPreExecutionInterruptionResponse {
    return new ModelReplyPreExecutionInterruptionResponse(
      createModelReplyPreExecutionInterruptionResponseContext(input),
    );
  }

  publish(
    input: ModelReplyPreExecutionInterruptionInput,
  ): Promise<PreExecutionInterruptionResolutionResult> {
    return this.context.response.publish(input);
  }
}
