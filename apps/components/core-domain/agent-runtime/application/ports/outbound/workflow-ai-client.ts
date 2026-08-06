export type {
  WorkflowAIChatInput,
  WorkflowAIChatMessage,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIContextAttachment,
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
  WorkflowAIToolExecutionProfile,
  WorkflowAIToolPolicy,
} from '../../../domain/runtime-session/index.js';

/**
 * Runtime-only extension used while invoking a model host.  The signal is not
 * part of the domain request and must never be projected or serialized.
 */
export type CancellableWorkflowAIInput<T extends object> = T & {
  readonly cancellationSignal?: AbortSignal;
};

export function workflowAICancellationSignal(input: object): AbortSignal | undefined {
  return (input as CancellableWorkflowAIInput<object>).cancellationSignal;
}
