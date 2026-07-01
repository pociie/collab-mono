import {
  PromptRunPreExecutionInterruptionResponse,
  type PromptRunPreExecutionInterruptionResponseDependencies,
  type PublishPromptRunPreExecutionInterruptionInput,
} from '../pre-execution/prompt-run-pre-execution-interruption-response.js';

export interface StatusReportPreExecutionInterruptionPublisher {
  publish(input: PublishPromptRunPreExecutionInterruptionInput): void;
}

export interface StatusReportPreExecutionInterruptionResponseContext {
  readonly response: StatusReportPreExecutionInterruptionPublisher;
}

export interface StatusReportPreExecutionInterruptionResponseContextInput
  extends PromptRunPreExecutionInterruptionResponseDependencies {
  readonly response?: StatusReportPreExecutionInterruptionPublisher;
}

export const createStatusReportPreExecutionInterruptionResponseContext = (
  input: StatusReportPreExecutionInterruptionResponseContextInput,
): StatusReportPreExecutionInterruptionResponseContext => ({
  response: input.response ?? PromptRunPreExecutionInterruptionResponse.from(input),
});
