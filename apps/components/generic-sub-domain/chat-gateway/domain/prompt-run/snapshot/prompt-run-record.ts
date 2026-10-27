import type {
  PromptRunContextRef,
} from '../context/prompt-run-context-ref.js';
import type {
  PromptRunLifecycleStatus,
} from '../lifecycle/prompt-run-lifecycle.js';
import type {
  PromptRunTaskRef,
} from './prompt-run-ref.js';

export interface OrchestratorRun {
  readonly id: string;
  readonly requestRefId: string;
  readonly taskRef?: PromptRunTaskRef;
  readonly userInstruction: string;
  readonly status: PromptRunLifecycleStatus;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly subAgentRunIds: readonly string[];
  readonly createdAt: number;
  readonly startedAt?: number;
  readonly completedAt?: number;
  readonly finalAnswer?: string;
  readonly reasoningStream?: string;
  readonly boundFlowIds?: readonly string[];
}

export interface SubAgentRun {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly status: PromptRunLifecycleStatus;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly manifestSnapshotId?: string;
  readonly flowId?: string;
  readonly output?: {
    readonly kind: 'text' | 'structured' | 'workspace_edit' | 'error';
    readonly summary: string;
    readonly content?: string;
    readonly data?: unknown;
  };
  readonly createdAt: number;
  readonly startedAt?: number;
  readonly completedAt?: number;
  readonly reasoningStream?: string;
}

export interface RunTraceEvent {
  readonly id: string;
  readonly runId: string;
  readonly runKind: 'orchestrator' | 'sub_agent';
  readonly ts: number;
  readonly type:
    | 'instruction_created'
    | 'routing_decision'
    | 'context_resolved'
    | 'model_started'
    | 'reasoning_delta'
    | 'tool_call'
    | 'tool_result'
    | 'web_fetch'
    | 'file_plan'
    | 'file_edit'
    | 'verification'
    | 'handoff'
    | 'continuation_loaded'
    | 'handoff_package_created'
    | 'handoff_context_filtered'
    | 'handoff_revision_recorded'
    | 'handoff_reload_loaded'
    | 'handoff_reload_deferred'
    | 'handoff_reload_requested'
    | 'guardrail'
    | 'context_assembly'
    | 'runtime_tools_projected'
    | 'context_inspection'
    | 'context_compaction'
    | 'context_sufficiency'
    | 'confidence'
    | 'dynamic_workflow_plan'
    | 'phase_requirement'
    | 'request_execution_expression_shadow'
    | 'a2a_reviewer_lifecycle'
    | 'a2a_reviewer_worker_synthesis'
    | 'consensus'
    | 'output_created'
    | 'error';
  readonly status?: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface RunTraceEventDraft {
  readonly runId: string;
  readonly runKind: RunTraceEvent['runKind'];
  readonly type: RunTraceEvent['type'];
  readonly status?: RunTraceEvent['status'];
  readonly summary: string;
  readonly detail?: unknown;
}

export interface OrchestratorRunPatch {
  readonly requestRefId?: string;
  readonly taskRef?: PromptRunTaskRef;
  readonly userInstruction?: string;
  readonly status?: PromptRunLifecycleStatus;
  readonly contextRefs?: readonly PromptRunContextRef[];
  readonly subAgentRunIds?: readonly string[];
  readonly createdAt?: number;
  readonly startedAt?: number;
  readonly completedAt?: number;
  readonly finalAnswer?: string;
  readonly reasoningStream?: string;
  readonly boundFlowIds?: readonly string[];
}

export interface SubAgentRunPatch {
  readonly orchestratorRunId?: string;
  readonly label?: string;
  readonly purpose?: string;
  readonly instruction?: string;
  readonly status?: PromptRunLifecycleStatus;
  readonly contextRefs?: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly manifestSnapshotId?: string;
  readonly flowId?: string;
  readonly output?: SubAgentRun['output'];
  readonly createdAt?: number;
  readonly startedAt?: number;
  readonly completedAt?: number;
  readonly reasoningStream?: string;
}
