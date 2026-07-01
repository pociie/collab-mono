import type {
  CoordinationDecisionAction,
} from '../outcome/coordination-outcome.js';

export interface CoordinationResolutionRequestSnapshot {
  readonly sessionId: string;
  readonly action?: CoordinationDecisionAction;
  readonly approved: boolean;
  readonly rejected: boolean;
}

export type CoordinationResolutionRequestStep =
  | {
      readonly kind: 'missing_session';
    }
  | {
      readonly kind: 'ready';
      readonly request: CoordinationResolutionRequest;
    };

export class CoordinationResolutionRequest {
  private constructor(private readonly request: CoordinationResolutionRequestSnapshot) {}

  static fromNegotiation(input: {
    readonly sessionId?: string;
    readonly approved?: boolean;
  }): CoordinationResolutionRequestStep {
    if (!input.sessionId) return { kind: 'missing_session' };
    return {
      kind: 'ready',
      request: new CoordinationResolutionRequest({
        sessionId: input.sessionId,
        approved: input.approved !== false,
        rejected: input.approved === false,
      }),
    };
  }

  static requestFromNegotiation(input: {
    readonly sessionId?: string;
    readonly approved?: boolean;
  }): CoordinationResolutionRequest | undefined {
    const step = CoordinationResolutionRequest.fromNegotiation(input);
    return step.kind === 'ready' ? step.request : undefined;
  }

  static fromCoordination(input: {
    readonly coordinationId?: string;
    readonly sessionId?: string;
    readonly approved?: boolean;
    readonly resolution?: {
      readonly action?: CoordinationDecisionAction;
    };
  }): CoordinationResolutionRequestStep {
    const sessionId = input.coordinationId ?? input.sessionId;
    if (!sessionId) return { kind: 'missing_session' };

    const action = input.resolution?.action;
    const rejected = input.approved === false || action === 'reject_and_cancel';
    return {
      kind: 'ready',
      request: new CoordinationResolutionRequest({
        sessionId,
        ...(action ? { action } : {}),
        approved: input.approved !== false && action !== 'reject_and_cancel',
        rejected,
      }),
    };
  }

  static requestFromCoordination(input: {
    readonly coordinationId?: string;
    readonly sessionId?: string;
    readonly approved?: boolean;
    readonly resolution?: {
      readonly action?: CoordinationDecisionAction;
    };
  }): CoordinationResolutionRequest | undefined {
    const step = CoordinationResolutionRequest.fromCoordination(input);
    return step.kind === 'ready' ? step.request : undefined;
  }

  snapshot(): CoordinationResolutionRequestSnapshot {
    return this.request;
  }

  actionFor(input: {
    readonly recommendedAction: CoordinationDecisionAction;
  }): CoordinationDecisionAction {
    if (this.request.action) return this.request.action;
    return this.request.rejected ? 'reject_and_cancel' : input.recommendedAction;
  }
}
