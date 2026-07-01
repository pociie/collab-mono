import type {
  ContextEvidenceContinuationCommand,
} from '../outcome/coordination-outcome.js';

export type CoordinationExecutionConclusionKind =
  | 'approval_gate_preserved'
  | 'execution_cancelled'
  | 'context_continuation_requested'
  | 'scope_change_accepted'
  | 'resume_authorized';

export interface CoordinationRunOutput {
  readonly kind: 'text' | 'error';
  readonly summary: string;
  readonly content?: string;
  readonly data?: Record<string, unknown>;
}

export interface CoordinationRunCompletion {
  readonly runId: string;
  readonly output: CoordinationRunOutput;
}

export interface CoordinationRunCancellation {
  readonly runId: string;
  readonly output: CoordinationRunOutput;
}

export interface CoordinationOrchestratorCompletion {
  readonly runId: string;
  readonly finalAnswer: string;
}

export type CoordinationReplyProjection =
  | {
      readonly kind: 'completed';
      readonly content: string;
      readonly requestRef: {
        readonly id: string;
        readonly label: string;
        readonly excerpt: string;
      };
    }
  | {
      readonly kind: 'error';
      readonly message: string;
      readonly requestRef: {
        readonly id: string;
        readonly label: string;
        readonly excerpt: string;
      };
    };

export interface CoordinationTraceProjection {
  readonly runId: string;
  readonly runKind: 'sub_agent';
  readonly type: 'guardrail' | 'continuation_loaded';
  readonly status: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: Record<string, unknown>;
}

export interface CoordinationExecutionConclusion {
  readonly kind: CoordinationExecutionConclusionKind;
  readonly guardrailTrace?: CoordinationTraceProjection;
  readonly continuationTrace?: CoordinationTraceProjection;
  readonly continuationCommand?: ContextEvidenceContinuationCommand;
  readonly primaryRunCompletion?: CoordinationRunCompletion;
  readonly orchestratorCompletion?: CoordinationOrchestratorCompletion;
  readonly orchestratorCancellation?: CoordinationOrchestratorCompletion;
  readonly subAgentCancellations: readonly CoordinationRunCancellation[];
  readonly reply?: CoordinationReplyProjection;
}
