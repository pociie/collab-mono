import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  PromptRunRuntimeDriverEvent,
  PromptRunRuntimeStreamStep,
  PromptRunUnifiedRuntimeStreamEvent,
  PromptRunWorkflowAIStreamEvent,
  PromptRunWorkflowAIStreamStep,
  PromptRunWorkflowTraceEvent,
} from './prompt-run-runtime-stream-types.js';
import {
  PromptRunRuntimeStreamStepProjection,
} from './prompt-run-runtime-stream-step.js';
import {
  PromptRunRuntimeTraceProjection,
} from './prompt-run-runtime-trace-projection.js';
import {
  PromptRunWorkflowAIStreamStepProjection,
} from './prompt-run-workflow-ai-stream-step.js';

export type {
  PromptRunRuntimeDriverEvent,
  PromptRunRuntimeOutputSnapshot,
  PromptRunRuntimeStreamStep,
  PromptRunUnifiedRuntimeStreamEvent,
  PromptRunWorkflowAIStreamEvent,
  PromptRunWorkflowAIStreamStep,
  PromptRunWorkflowTraceEvent,
} from './prompt-run-runtime-stream-types.js';

export class PromptRunRuntimeStreamProjection {
  static modelStartedTrace(input: {
    readonly runId: string;
    readonly summary: string;
  }): PromptRunTraceIntent {
    return PromptRunRuntimeTraceProjection.modelStartedTrace(input);
  }

  static reasoningDeltaTrace(input: {
    readonly runId: string;
    readonly text: string;
  }): PromptRunTraceIntent {
    return PromptRunRuntimeTraceProjection.reasoningDeltaTrace(input);
  }

  static workflowTraceEvent(input: {
    readonly runId: string;
    readonly event: PromptRunWorkflowTraceEvent;
  }): PromptRunTraceIntent {
    return PromptRunRuntimeTraceProjection.workflowTraceEvent(input);
  }

  static runtimeDriverEvent(input: {
    readonly runId: string;
    readonly event: PromptRunRuntimeDriverEvent;
  }): PromptRunTraceIntent {
    return PromptRunRuntimeTraceProjection.runtimeDriverEvent(input);
  }

  static unifiedRuntimeStreamStep(input: {
    readonly runId: string;
    readonly event: PromptRunUnifiedRuntimeStreamEvent;
  }): PromptRunRuntimeStreamStep {
    return PromptRunRuntimeStreamStepProjection.from(input);
  }

  static workflowAIStreamStep(input: {
    readonly runId: string;
    readonly event: PromptRunWorkflowAIStreamEvent;
    readonly projectTraceEvents?: boolean;
  }): PromptRunWorkflowAIStreamStep {
    return PromptRunWorkflowAIStreamStepProjection.from(input);
  }
}
