import {
  type PublishPromptRunPreExecutionInterruptionInput,
} from './prompt-run-pre-execution-interruption-response.js';
import {
  createWorkspaceEditPreExecutionInterruptionResponseContext,
  type WorkspaceEditPreExecutionInterruptionResponseContext,
  type WorkspaceEditPreExecutionInterruptionResponseContextInput,
} from './workspace-edit-pre-execution-interruption-response-collaborators.js';

export type {
  WorkspaceEditPreExecutionInterruptionResponseContext,
  WorkspaceEditPreExecutionInterruptionResponseContextInput,
} from './workspace-edit-pre-execution-interruption-response-collaborators.js';

export interface WorkspaceEditPreExecutionInterruptionInput
  extends PublishPromptRunPreExecutionInterruptionInput {}

export class WorkspaceEditPreExecutionInterruptionResponse {
  private constructor(private readonly context: WorkspaceEditPreExecutionInterruptionResponseContext) {}

  static from(
    input: WorkspaceEditPreExecutionInterruptionResponseContextInput,
  ): WorkspaceEditPreExecutionInterruptionResponse {
    return new WorkspaceEditPreExecutionInterruptionResponse(
      createWorkspaceEditPreExecutionInterruptionResponseContext(input),
    );
  }

  publish(input: WorkspaceEditPreExecutionInterruptionInput): void {
    this.context.response.publish(input);
  }
}
