export interface PromptRunTraceIntent {
  readonly runId: string;
  readonly runKind: 'orchestrator' | 'sub_agent';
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

export interface PromptOrchestratorRunDraft<TTaskRef = unknown, TContextRef = unknown> {
  readonly id: string;
  readonly requestRefId: string;
  readonly taskRef?: TTaskRef;
  readonly userInstruction: string;
  readonly status: 'running';
  readonly contextRefs: readonly TContextRef[];
  readonly subAgentRunIds: readonly string[];
  readonly createdAt: number;
  readonly startedAt: number;
}

export interface PromptSubAgentRunDraft<TContextRef = unknown> {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly status: 'running';
  readonly contextRefs: readonly TContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId?: string;
  readonly createdAt: number;
  readonly startedAt: number;
}

export interface PromptOrchestratorRunStart<TTaskRef = unknown, TContextRef = unknown> {
  readonly run: PromptOrchestratorRunDraft<TTaskRef, TContextRef>;
  readonly traces: readonly PromptRunTraceIntent[];
}

export interface PromptSubAgentRunStart<TContextRef = unknown> {
  readonly orchestratorSubAgentRunIds: readonly string[];
  readonly run: PromptSubAgentRunDraft<TContextRef>;
  readonly traces: readonly PromptRunTraceIntent[];
}

export class PromptRunStart {
  static receiveInstruction<TTaskRef, TContextRef>(input: {
    readonly runId: string;
    readonly requestRefId: string;
    readonly taskRef?: TTaskRef;
    readonly instruction: string;
    readonly contextRefs?: readonly TContextRef[];
    readonly now: number;
  }): PromptOrchestratorRunStart<TTaskRef, TContextRef> {
    const contextRefs = [...(input.contextRefs ?? [])];
    const run: PromptOrchestratorRunDraft<TTaskRef, TContextRef> = {
      id: assertRunId(input.runId),
      requestRefId: assertRunId(input.requestRefId),
      taskRef: input.taskRef,
      userInstruction: input.instruction,
      status: 'running',
      contextRefs,
      subAgentRunIds: [],
      createdAt: input.now,
      startedAt: input.now,
    };
    return {
      run,
      traces: [
        {
          runId: run.id,
          runKind: 'orchestrator',
          type: 'instruction_created',
          status: 'success',
          summary: input.instruction,
        },
        ...(contextRefs.length > 0 ? [{
          runId: run.id,
          runKind: 'orchestrator' as const,
          type: 'context_resolved' as const,
          status: 'success' as const,
          summary: `@ 컨텍스트 ${contextRefs.length}개를 현재 요청에 연결했습니다.`,
          detail: contextRefs,
        }] : []),
      ],
    };
  }

  static delegateSubAgent<TContextRef>(input: {
    readonly runId: string;
    readonly orchestratorRunId: string;
    readonly existingSubAgentRunIds: readonly string[];
    readonly label: string;
    readonly purpose: string;
    readonly instruction: string;
    readonly contextRefs?: readonly TContextRef[];
    readonly providerId?: string;
    readonly model?: string;
    readonly flowId?: string;
    readonly now: number;
  }): PromptSubAgentRunStart<TContextRef> {
    const run: PromptSubAgentRunDraft<TContextRef> = {
      id: assertRunId(input.runId),
      orchestratorRunId: assertRunId(input.orchestratorRunId),
      label: input.label,
      purpose: input.purpose,
      instruction: input.instruction,
      status: 'running',
      contextRefs: [...(input.contextRefs ?? [])],
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
      createdAt: input.now,
      startedAt: input.now,
    };
    return {
      orchestratorSubAgentRunIds: [...input.existingSubAgentRunIds, run.id],
      run,
      traces: [
        {
          runId: input.orchestratorRunId,
          runKind: 'orchestrator',
          type: 'handoff',
          status: 'success',
          summary: `${run.label} sub-agent run을 시작했습니다.`,
          detail: { subAgentRunId: run.id, instruction: run.instruction },
        },
        {
          runId: run.id,
          runKind: 'sub_agent',
          type: 'instruction_created',
          status: 'success',
          summary: run.instruction,
        },
      ],
    };
  }
}

function assertRunId(value: string): string {
  const normalized = value.trim();
  if (!normalized) throw new Error('Prompt run start requires a run id.');
  return normalized;
}
