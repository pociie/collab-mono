import type {
  PromptRunWorkflowAIStreamEvent,
  PromptRunWorkflowAIStreamStep,
} from './prompt-run-runtime-stream-types.js';
import {
  PromptRunRuntimeTraceProjection,
} from './prompt-run-runtime-trace-projection.js';

export class PromptRunWorkflowAIStreamStepProjection {
  static from(input: {
    readonly runId: string;
    readonly event: PromptRunWorkflowAIStreamEvent;
    readonly projectTraceEvents?: boolean;
  }): PromptRunWorkflowAIStreamStep {
    const { event } = input;
    if (event.type === 'started') return {};
    if (event.type === 'text_delta') {
      return {
        replyDelta: event.text,
        clientStreamEvent: event,
      };
    }
    if (event.type === 'completed') {
      return {
        completedReply: event.text,
      };
    }
    if (event.type === 'reasoning_summary_delta') {
      return {
        trace: PromptRunRuntimeTraceProjection.reasoningDeltaTrace({
          runId: input.runId,
          text: event.text,
        }),
        reasoningText: event.text,
        clientStreamEvent: event,
      };
    }
    return {
      trace: input.projectTraceEvents
        ? PromptRunRuntimeTraceProjection.workflowTraceEvent({
          runId: input.runId,
          event: event.event,
        })
        : undefined,
      clientStreamEvent: event,
    };
  }
}
