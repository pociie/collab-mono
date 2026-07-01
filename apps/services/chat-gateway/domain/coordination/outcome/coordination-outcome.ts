export type CoordinationDecisionAction =
  | 'promote_to_approval'
  | 'reject_and_cancel'
  | 'request_context'
  | 'apply_scope_change'
  | 'resume_without_approval';

export interface ContextEvidenceContinuationCommand {
  readonly kind: 'resume_with_context_evidence';
  readonly status: 'ready';
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunId: string;
  readonly coordinationId: string;
  readonly evidenceKind: 'coordination_response';
  readonly loadedContext: readonly {
    readonly kind: 'coordination_response';
    readonly label: string;
    readonly excerpt: string;
    readonly sourceRef: string;
  }[];
}

export interface CoordinationOutcomeSession {
  readonly id: string;
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly title: string;
  readonly summary: string;
  readonly responses: readonly {
    readonly response: unknown;
  }[];
  readonly consensus?: {
    readonly recommendations: readonly string[];
  };
}

export class CoordinationOutcome {
  private constructor(
    private readonly session: CoordinationOutcomeSession,
    private readonly action: CoordinationDecisionAction,
  ) {}

  static from(
    session: CoordinationOutcomeSession,
    action: CoordinationDecisionAction,
  ): CoordinationOutcome {
    return new CoordinationOutcome(session, action);
  }

  decisionAction(): CoordinationDecisionAction {
    return this.action;
  }

  orchestratorRunId(): string {
    return this.session.orchestratorRunId;
  }

  finalAnswer(): string {
    if (this.action === 'request_context') return this.contextRequestReply();
    if (this.action === 'reject_and_cancel') return '조정 결과에 따라 작업을 중단했습니다.';
    if (this.action === 'apply_scope_change') {
      return '조정 결과에 따라 작업 범위 수정을 수락했습니다. 후속 요청에서 수정된 범위를 기준으로 이어갈 수 있습니다.';
    }
    if (this.action === 'resume_without_approval') {
      return '조정 결과에 따라 추가 승인 없이 작업을 이어갈 수 있습니다.';
    }
    return '조정 결과에 따라 기존 승인 대기 흐름으로 진행합니다.';
  }

  latestResponse(): string | undefined {
    const response = this.session.responses.at(-1)?.response;
    if (!response) return undefined;
    if (typeof response === 'string') return response;
    if (typeof response !== 'object') return String(response);
    const value = response as { direction?: unknown; note?: unknown; answers?: unknown };
    if (typeof value.direction === 'string') return value.direction;
    if (typeof value.note === 'string') return value.note;
    if (value.answers) return JSON.stringify(value.answers);
    return JSON.stringify(response);
  }

  traceStatus(): 'success' | 'failed' | 'running' {
    if (this.action === 'reject_and_cancel') return 'failed';
    if (this.action === 'request_context') return 'running';
    return 'success';
  }

  traceSummary(): string {
    return `Coordination resolved: ${this.action}`;
  }

  traceDetail(): Record<string, unknown> {
    return {
      coordinationId: this.session.id,
      requestRefId: this.session.requestRefId,
      action: this.action,
      summary: this.session.summary,
      responseCount: this.session.responses.length,
    };
  }

  primaryRunOutput(data?: Record<string, unknown>): {
    readonly kind: 'text';
    readonly summary: string;
    readonly content: string;
    readonly data: Record<string, unknown>;
  } {
    return {
      kind: 'text',
      summary: this.session.summary,
      content: this.finalAnswer(),
      data: {
        coordinationId: this.session.id,
        negotiationSessionId: this.session.id,
        action: this.action,
        ...data,
      },
    };
  }

  continuationCommand(input: {
    readonly primaryRunId: string;
  }): ContextEvidenceContinuationCommand | undefined {
    if (this.session.responses.length === 0) return undefined;
    const latestResponse = this.latestResponse();
    return {
      kind: 'resume_with_context_evidence',
      status: 'ready',
      requestRefId: this.session.requestRefId,
      orchestratorRunId: this.session.orchestratorRunId,
      subAgentRunId: input.primaryRunId,
      coordinationId: this.session.id,
      evidenceKind: 'coordination_response',
      loadedContext: latestResponse ? [{
        kind: 'coordination_response',
        label: `${this.session.title} response`,
        excerpt: latestResponse,
        sourceRef: this.session.id,
      }] : [],
    };
  }

  continuationTraceDetail(command: ContextEvidenceContinuationCommand): Record<string, unknown> {
    return {
      type: 'coordination_response_loaded',
      coordinationId: this.session.id,
      requestRefId: this.session.requestRefId,
      responseCount: this.session.responses.length,
      latestResponse: this.latestResponse(),
      continuationCommand: command,
    };
  }

  requestRef(label: string): { readonly id: string; readonly label: string; readonly excerpt: string } {
    return {
      id: this.session.requestRefId,
      label,
      excerpt: this.session.summary,
    };
  }

  private contextRequestReply(): string {
    const latestResponse = this.latestResponse();
    if (latestResponse) {
      return [
        '조정 응답을 보완 컨텍스트로 반영했습니다.',
        this.session.summary,
        `반영된 지침: ${latestResponse}`,
        '원래 요청을 이어가기 위한 continuation command를 생성했습니다.',
      ].join('\n');
    }
    const recommendations = this.session.consensus?.recommendations ?? [];
    return [
      '작업을 계속하려면 추가 컨텍스트가 필요합니다.',
      this.session.summary,
      recommendations.length ? `권장 조치: ${recommendations.join(' ')}` : '',
    ].filter(Boolean).join('\n');
  }
}
