import type {
  PromptRunRuntimeOutputSnapshot,
  PromptRunRuntimeStreamStep,
  PromptRunUnifiedRuntimeStreamEvent,
} from './prompt-run-runtime-stream-types.js';
import {
  isRuntimeDriverTraceEvent,
  PromptRunRuntimeTraceProjection,
} from './prompt-run-runtime-trace-projection.js';

export class PromptRunRuntimeStreamStepProjection {
  static from(input: {
    readonly runId: string;
    readonly event: PromptRunUnifiedRuntimeStreamEvent;
  }): PromptRunRuntimeStreamStep {
    const { event } = input;
    if (event.type === 'text_delta') {
      return {
        replyDelta: event.text,
      };
    }
    if (event.type === 'output_created') {
      return {
        completedReply: runtimeOutputReply(event.output),
      };
    }
    if (event.type === 'reasoning_delta') {
      return {
        trace: PromptRunRuntimeTraceProjection.runtimeDriverEvent({
          runId: input.runId,
          event,
        }),
        reasoningText: event.text,
        clientStreamEvent: {
          type: 'reasoning_summary_delta',
          text: event.text,
        },
      };
    }
    if (!isRuntimeDriverTraceEvent(event)) return {};
    return {
      trace: PromptRunRuntimeTraceProjection.runtimeDriverEvent({
        runId: input.runId,
        event,
      }),
    };
  }
}

function runtimeOutputReply(output: PromptRunRuntimeOutputSnapshot): string {
  if (output.kind === 'text' && typeof output.content === 'string') return output.content;
  return JSON.stringify('value' in output ? output.value : undefined);
}
