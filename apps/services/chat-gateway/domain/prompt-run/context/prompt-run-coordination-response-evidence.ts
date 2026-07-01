import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunCoordinationResponseSession {
  readonly id: string;
  readonly requestRefId: string;
  readonly subAgentRunIds: readonly string[];
}

export interface PromptRunCoordinationResponseTraceDetail {
  readonly type: 'context_evidence_candidate';
  readonly kind: 'coordination_response';
  readonly materializationStatus: 'candidate';
  readonly coordinationId: string;
  readonly requestRefId: string;
  readonly responderId: string;
  readonly response: unknown;
}

export class PromptRunCoordinationResponseEvidence {
  private constructor(
    private readonly input: {
      readonly session: PromptRunCoordinationResponseSession;
      readonly responderId: string;
      readonly response: unknown;
    },
  ) {}

  static from(input: {
    readonly session: PromptRunCoordinationResponseSession;
    readonly responderId: string;
    readonly response: unknown;
  }): PromptRunCoordinationResponseEvidence {
    return new PromptRunCoordinationResponseEvidence(input);
  }

  primaryRunTrace(): PromptRunTraceIntent | undefined {
    const primaryRunId = this.input.session.subAgentRunIds[0];
    if (!primaryRunId) return undefined;

    return {
      runId: primaryRunId,
      runKind: 'sub_agent',
      type: 'context_resolved',
      status: 'running',
      summary: `Coordination response recorded as context evidence: ${this.input.session.id}`,
      detail: this.traceDetail(),
    };
  }

  traceDetail(): PromptRunCoordinationResponseTraceDetail {
    return {
      type: 'context_evidence_candidate',
      kind: 'coordination_response',
      materializationStatus: 'candidate',
      coordinationId: this.input.session.id,
      requestRefId: this.input.session.requestRefId,
      responderId: this.input.responderId,
      response: this.input.response,
    };
  }
}
