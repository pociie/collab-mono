import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export type PromptRunWorkflowTraceEvent =
  | { readonly type: 'step'; readonly label: string; readonly content?: string }
  | { readonly type: 'tool'; readonly toolName: string; readonly status: PromptRunTraceIntent['status']; readonly summary?: string }
  | { readonly type: 'file'; readonly action: 'explored' | 'edited'; readonly count: number; readonly paths?: readonly string[] }
  | { readonly type: 'web'; readonly action: 'fetched' | 'rendered'; readonly url: string; readonly status: string }
  | {
    readonly type: 'terminal';
    readonly command: string;
    readonly cwd?: string;
    readonly status: 'blocked' | 'running' | 'success' | 'failed';
    readonly stdout?: string;
    readonly stderr?: string;
    readonly exitCode?: number;
    readonly policy?: 'disabled' | 'readOnly' | 'allowed';
  };

export type PromptRunRuntimeDriverEvent =
  | { readonly type: 'driver_selected'; readonly surface: string; readonly reason: string }
  | {
    readonly type: 'runtime_tools_projected';
    readonly projection: {
      readonly skills: readonly unknown[];
      readonly mcps: readonly { readonly status?: string; readonly name?: string }[];
      readonly nativeTools: readonly unknown[];
    };
  }
  | { readonly type: 'model_started'; readonly providerId: string; readonly model: string }
  | { readonly type: 'reasoning_delta'; readonly text: string }
  | {
    readonly type: 'tool_call';
    readonly toolName: string;
    readonly status: PromptRunTraceIntent['status'];
    readonly detail?: unknown;
  }
  | { readonly type: 'model_trace'; readonly label: string; readonly detail?: unknown };

export type PromptRunRuntimeOutputSnapshot =
  | { readonly kind: 'text'; readonly content: string }
  | { readonly kind: string; readonly value?: unknown; readonly content?: string };

export type PromptRunUnifiedRuntimeStreamEvent =
  | PromptRunRuntimeDriverEvent
  | { readonly type: 'text_delta'; readonly text: string }
  | { readonly type: 'output_created'; readonly output: PromptRunRuntimeOutputSnapshot }
  | {
    readonly type:
      | 'runtime_manifest_recorded'
      | 'context_assembly'
      | 'context_inspection'
      | 'continuation_loaded'
      | 'handoff_package_created'
      | 'handoff_reload_loaded'
      | 'handoff_reload_deferred'
      | 'guardrail'
      | 'phase_requirement'
      | 'request_execution_expression_shadow'
      | 'workflow_observation_recorded';
    readonly [key: string]: unknown;
  };

export interface PromptRunRuntimeStreamStep {
  readonly trace?: PromptRunTraceIntent;
  readonly reasoningText?: string;
  readonly clientStreamEvent?: {
    readonly type: 'reasoning_summary_delta';
    readonly text: string;
  };
  readonly replyDelta?: string;
  readonly completedReply?: string;
}

export type PromptRunWorkflowAIStreamEvent =
  | { readonly type: 'started' }
  | { readonly type: 'reasoning_summary_delta'; readonly text: string }
  | { readonly type: 'trace_event'; readonly event: PromptRunWorkflowTraceEvent }
  | { readonly type: 'text_delta'; readonly text: string }
  | { readonly type: 'completed'; readonly text: string };

export interface PromptRunWorkflowAIStreamStep {
  readonly trace?: PromptRunTraceIntent;
  readonly reasoningText?: string;
  readonly clientStreamEvent?: PromptRunWorkflowAIStreamEvent;
  readonly replyDelta?: string;
  readonly completedReply?: string;
}
