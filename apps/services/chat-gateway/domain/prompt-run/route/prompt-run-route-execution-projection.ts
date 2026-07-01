import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunRouteExecutionGateDecision {
  readonly shouldStop?: boolean;
  readonly shouldRequestContext?: boolean;
  readonly summary: string;
}

export class PromptRunRouteExecutionGateOutcome {
  private constructor(private readonly decision: PromptRunRouteExecutionGateDecision) {}

  static fromDecision(decision: PromptRunRouteExecutionGateDecision): PromptRunRouteExecutionGateOutcome {
    return new PromptRunRouteExecutionGateOutcome(decision);
  }

  traceStatus(): PromptRunTraceIntent['status'] {
    if (this.decision.shouldStop) return 'failed';
    if (this.decision.shouldRequestContext) return 'running';
    return 'success';
  }
}

export class PromptRunRouteExecutionProjection {
  static subAgentTrace(input: {
    readonly runId: string;
    readonly type: PromptRunTraceIntent['type'];
    readonly status?: PromptRunTraceIntent['status'];
    readonly summary: string;
    readonly detail?: unknown;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: input.type,
      status: input.status,
      summary: input.summary,
      detail: input.detail,
    };
  }

  static modelStartedTrace(input: {
    readonly runId: string;
    readonly route: 'status_query' | 'model_response';
    readonly providerId?: string;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'model_started',
      status: 'running',
      summary: input.route === 'status_query'
        ? 'Status Reporter LLM이 RunStatusSnapshot을 읽는 중입니다.'
        : `${input.providerId ?? 'selected provider'} 모델 응답 생성을 시작했습니다.`,
    };
  }

  static outputCreatedTrace(input: {
    readonly runId: string;
    readonly summary: string;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'output_created',
      status: 'success',
      summary: input.summary,
    };
  }

  static failedTrace(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly message: string;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: input.runKind,
      type: 'error',
      status: 'failed',
      summary: input.message,
    };
  }

  static guardrailTrace(input: {
    readonly runId: string;
    readonly runKind?: PromptRunTraceIntent['runKind'];
    readonly status?: PromptRunTraceIntent['status'];
    readonly summary: string;
    readonly detail?: unknown;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: input.runKind ?? 'sub_agent',
      type: 'guardrail',
      status: input.status ?? 'running',
      summary: input.summary,
      detail: input.detail,
    };
  }

  static consensusGateTrace(input: {
    readonly runId: string;
    readonly runKind?: PromptRunTraceIntent['runKind'];
    readonly decision: PromptRunRouteExecutionGateDecision;
    readonly summaryPrefix?: string;
    readonly detail?: unknown;
  }): PromptRunTraceIntent {
    const outcome = PromptRunRouteExecutionGateOutcome.fromDecision(input.decision);
    return PromptRunRouteExecutionProjection.guardrailTrace({
      runId: input.runId,
      runKind: input.runKind,
      status: outcome.traceStatus(),
      summary: input.summaryPrefix
        ? `${input.summaryPrefix}: ${input.decision.summary}`
        : input.decision.summary,
      detail: input.detail ?? input.decision,
    });
  }

  static workspaceEditApprovalWaitingTrace(input: {
    readonly runId: string;
    readonly files?: readonly unknown[];
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'tool_call',
      status: 'running',
      summary: '워크스페이스 파일 작성 전 사용자 권한 확인을 기다리는 중입니다.',
      detail: input.files,
    };
  }
}
