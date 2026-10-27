import type {
  PromptReplyDeliverySnapshot,
} from '../reply/prompt-reply.js';
import {
  PromptReply,
} from '../reply/prompt-reply.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export type PreExecutionInterruptionKind =
  | 'guardrail'
  | 'handoff_review'
  | 'request_context'
  | 'request_approval'
  | 'stop';

export interface PreExecutionInterruptionSnapshot {
  readonly kind: PreExecutionInterruptionKind;
  readonly summary: string;
  readonly response: string;
  readonly detail: unknown;
}

export interface HandoffReviewRequest {
  readonly title: string;
  readonly summary: string;
  readonly kind: 'handoff_review';
  readonly requestedPermissions: readonly string[];
  readonly risks: readonly string[];
}

export interface PreExecutionSubAgentOutput {
  readonly kind: 'text';
  readonly summary: string;
  readonly content: string;
  readonly data?: {
    readonly negotiationSessionId?: string;
    readonly contextRequestId?: string;
  };
}

export interface PreExecutionTrace {
  readonly type: 'output_created';
  readonly status: 'success';
  readonly summary: string;
  readonly detail: unknown;
}

export interface PreExecutionSubAgentPatch {
  readonly status: 'waiting_context' | 'waiting_approval' | 'completed';
  readonly completedAt: number;
  readonly output: PreExecutionSubAgentOutput;
}

export interface PreExecutionOrchestratorPatch {
  readonly status: 'waiting_context' | 'waiting_approval' | 'completed';
  readonly completedAt?: number;
  readonly finalAnswer: string;
}

export interface PreExecutionRunImpact {
  readonly subAgentPatch: PreExecutionSubAgentPatch;
  readonly orchestratorPatch: PreExecutionOrchestratorPatch;
  readonly runTrace: PromptRunTraceIntent;
  readonly replyDelivery: PromptReplyDeliverySnapshot;
}

export class PreExecutionWaitingState {
  private constructor(private readonly kind: PreExecutionInterruptionKind) {}

  static fromKind(kind: PreExecutionInterruptionKind): PreExecutionWaitingState {
    return new PreExecutionWaitingState(kind);
  }

  runStatus(): 'waiting_context' | 'waiting_approval' | 'completed' {
    if (this.kind === 'request_context') return 'waiting_context';
    if (this.kind === 'request_approval' || this.kind === 'handoff_review') {
      return 'waiting_approval';
    }
    return 'completed';
  }

  orchestratorCompletedAt(completedAt: number): number | undefined {
    return this.runStatus() === 'completed' ? completedAt : undefined;
  }
}

export class PromptRunPreExecutionInterruption {
  private constructor(private readonly snapshot: PreExecutionInterruptionSnapshot) {}

  static from(snapshot: PreExecutionInterruptionSnapshot): PromptRunPreExecutionInterruption {
    return new PromptRunPreExecutionInterruption(snapshot);
  }

  reply(): string {
    return this.snapshot.response;
  }

  waitingState(): PreExecutionWaitingState {
    return PreExecutionWaitingState.fromKind(this.snapshot.kind);
  }

  handoffReviewRequest(): HandoffReviewRequest | undefined {
    if (this.snapshot.kind !== 'handoff_review') return undefined;
    return {
      title: '핸드오프 컨텍스트 검토',
      summary: this.snapshot.summary,
      kind: 'handoff_review',
      requestedPermissions: ['handoff.review'],
      risks: [
        'stale context가 다음 agent 초기 컨텍스트에 포함될 수 있습니다.',
        '이전 세션 상태와 현재 작업 범위가 일치하지 않을 수 있습니다.',
      ],
    };
  }

  subAgentOutput(input?: {
    readonly negotiationSessionId?: string;
    readonly contextRequestId?: string;
  }): PreExecutionSubAgentOutput {
    const data = input?.negotiationSessionId || input?.contextRequestId
      ? {
          ...(input.negotiationSessionId
            ? { negotiationSessionId: input.negotiationSessionId }
            : {}),
          ...(input.contextRequestId ? { contextRequestId: input.contextRequestId } : {}),
        }
      : undefined;
    return {
      kind: 'text',
      summary: this.snapshot.summary,
      content: this.snapshot.response,
      ...(data ? { data } : {}),
    };
  }

  subAgentPatch(input: {
    readonly completedAt: number;
    readonly negotiationSessionId?: string;
    readonly contextRequestId?: string;
  }): PreExecutionSubAgentPatch {
    return {
      status: this.waitingState().runStatus(),
      completedAt: input.completedAt,
      output: this.subAgentOutput({
        negotiationSessionId: input.negotiationSessionId,
        contextRequestId: input.contextRequestId,
      }),
    };
  }

  orchestratorPatch(input: {
    readonly completedAt: number;
  }): PreExecutionOrchestratorPatch {
    const waitingState = this.waitingState();
    return {
      status: waitingState.runStatus(),
      completedAt: waitingState.orchestratorCompletedAt(input.completedAt),
      finalAnswer: this.reply(),
    };
  }

  replyDelivery(input: {
    readonly completedAt: number;
    readonly maxChunkLength?: number;
  }): PromptReplyDeliverySnapshot {
    return PromptReply.fromText(this.reply()).delivery(input);
  }

  trace(): PreExecutionTrace {
    return {
      type: 'output_created',
      status: 'success',
      summary: '실행 전 정책 판단 안내를 생성했습니다.',
      detail: this.snapshot.detail,
    };
  }

  runTrace(input: { readonly runId: string }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      ...this.trace(),
    };
  }

  runImpact(input: {
    readonly subAgentRunId: string;
    readonly completedAt: number;
    readonly negotiationSessionId?: string;
    readonly contextRequestId?: string;
  }): PreExecutionRunImpact {
    return {
      subAgentPatch: this.subAgentPatch({
        completedAt: input.completedAt,
        negotiationSessionId: input.negotiationSessionId,
        contextRequestId: input.contextRequestId,
      }),
      orchestratorPatch: this.orchestratorPatch({
        completedAt: input.completedAt,
      }),
      runTrace: this.runTrace({
        runId: input.subAgentRunId,
      }),
      replyDelivery: this.replyDelivery({
        completedAt: input.completedAt,
      }),
    };
  }
}
