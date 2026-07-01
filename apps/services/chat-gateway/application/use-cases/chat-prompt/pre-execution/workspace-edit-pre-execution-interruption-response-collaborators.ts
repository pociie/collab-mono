import {
  PromptRunPreExecutionInterruptionResponse,
  type PromptRunPreExecutionInterruptionResponseDependencies,
  type PromptRunPreExecutionInterruptionPublisher,
} from './prompt-run-pre-execution-interruption-response.js';

export interface WorkspaceEditPreExecutionInterruptionResponseContext {
  readonly response: PromptRunPreExecutionInterruptionPublisher;
}

export interface WorkspaceEditPreExecutionInterruptionResponseContextInput
  extends PromptRunPreExecutionInterruptionResponseDependencies {
  readonly response?: PromptRunPreExecutionInterruptionPublisher;
}

export const createWorkspaceEditPreExecutionInterruptionResponseContext = (
  input: WorkspaceEditPreExecutionInterruptionResponseContextInput,
): WorkspaceEditPreExecutionInterruptionResponseContext => ({
  response: input.response ?? PromptRunPreExecutionInterruptionResponse.from(input),
});
