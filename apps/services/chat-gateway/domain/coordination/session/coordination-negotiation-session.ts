import type {
  CoordinationDecisionAction,
} from '../outcome/coordination-outcome.js';
import type {
  CoordinationRequest,
} from '../request/coordination-conversation-snapshots.js';

export type NegotiationSessionKind =
  | 'permission_gate'
  | 'context_request'
  | 'agent_disagreement'
  | 'scope_adjustment'
  | 'tool_policy_adjustment'
  | 'handoff_review';

export type NegotiationSessionStatus =
  | 'open'
  | 'resolved'
  | 'rejected'
  | 'expired';

export type NegotiationDecisionOwner =
  | 'user'
  | 'orchestrator'
  | 'quorum'
  | 'policy';

export type NegotiationProposalStance =
  | 'approve'
  | 'reject'
  | 'request_context'
  | 'modify_scope'
  | 'defer';

export interface NegotiationEvidence {
  readonly kind:
    | 'missing_context'
    | 'approval_required'
    | 'scope_mismatch'
    | 'policy_blocked'
    | 'agent_disagreement'
    | 'risk_unresolved'
    | 'output_ready'
    | 'output_error';
  readonly source: 'trigger' | 'consensus' | 'guardrail' | 'sub_agent_output' | 'runtime_trace';
  readonly severity?: 'info' | 'warning' | 'blocking';
  readonly summary: string;
  readonly traceEventId?: string;
}

export interface NegotiationParticipant {
  readonly runId: string;
  readonly label: string;
  readonly role: 'orchestrator' | 'sub_agent' | 'policy' | 'tool';
}

export interface NegotiationProposal {
  readonly id: string;
  readonly participantRunId: string;
  readonly participantLabel: string;
  readonly stance: NegotiationProposalStance;
  readonly confidence: number;
  readonly rationale: string;
  readonly requestedPermissions: readonly string[];
  readonly suggestedChanges?: unknown;
  readonly risks: readonly string[];
  readonly traceEventIds: readonly string[];
  readonly evidence?: readonly NegotiationEvidence[];
  readonly createdAt: number;
}

export interface NegotiationRound {
  readonly id: string;
  readonly index: number;
  readonly status: 'collecting' | 'ready' | 'closed';
  readonly proposals: readonly NegotiationProposal[];
  readonly summary: string;
  readonly createdAt: number;
  readonly closedAt?: number;
}

export interface NegotiationResponse {
  readonly id: string;
  readonly responderId: string;
  readonly response: unknown;
  readonly createdAt: number;
}

export interface NegotiationConsensus {
  readonly agreementScore: number;
  readonly quorumStatus: 'met' | 'not_met';
  readonly dissentCount: number;
  readonly unresolvedRisks: readonly string[];
  readonly decision: 'proceed' | 'proceed_with_approval' | 'request_context' | 'stop';
  readonly recommendations: readonly string[];
}

export interface CoordinationNegotiationSessionRecord {
  readonly id: string;
  readonly requestRefId: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunIds: readonly string[];
  readonly kind: NegotiationSessionKind;
  readonly status: NegotiationSessionStatus;
  readonly title: string;
  readonly summary: string;
  readonly decisionOwner: NegotiationDecisionOwner;
  readonly participants: readonly NegotiationParticipant[];
  readonly rounds: readonly NegotiationRound[];
  readonly responses: readonly NegotiationResponse[];
  readonly recommendedAction: CoordinationDecisionAction;
  readonly consensus?: NegotiationConsensus;
  readonly controlSurface?: CoordinationRequest['controlSurface'];
  readonly artifactExpectations?: CoordinationRequest['artifactExpectations'];
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly resolvedAt?: number;
}

export interface CoordinationNegotiationRound {
  readonly status: 'collecting' | 'ready' | 'closed';
  readonly closedAt?: number;
}

export interface CoordinationNegotiationResponse {
  readonly id: string;
  readonly responderId: string;
  readonly response: unknown;
  readonly createdAt: number;
}

export interface CoordinationNegotiationSessionSnapshot {
  readonly id: string;
  readonly status: 'open' | 'resolved' | 'rejected' | 'expired';
  readonly recommendedAction: CoordinationDecisionAction;
  readonly rounds: readonly CoordinationNegotiationRound[];
  readonly responses: readonly CoordinationNegotiationResponse[];
  readonly updatedAt: number;
  readonly resolvedAt?: number;
}

export type CoordinationSessionClientEventType = 'coordination_updated' | 'coordination_resolved';

export type CoordinationNegotiationResponseWindow =
  | {
      readonly kind: 'accepting_response';
    }
  | {
      readonly kind: 'closed';
    };

export type CoordinationNegotiationResolutionVisibility =
  | {
      readonly kind: 'active';
    }
  | {
      readonly kind: 'recent_resolution';
    };

export type CoordinationNegotiationResolutionStep<TSession> =
  | {
      readonly kind: 'resolved';
      readonly session: TSession;
    }
  | {
      readonly kind: 'unavailable';
      readonly reason: 'response_window_closed';
    };

export type CoordinationNegotiationResponseSubmissionStep<TSession> =
  | {
      readonly kind: 'submitted';
      readonly session: TSession;
    }
  | {
      readonly kind: 'unavailable';
      readonly reason: 'response_window_closed';
    };

export class CoordinationNegotiationSessionState {
  private constructor(private readonly status: CoordinationNegotiationSessionSnapshot['status']) {}

  static fromStatus(status: CoordinationNegotiationSessionSnapshot['status']): CoordinationNegotiationSessionState {
    return new CoordinationNegotiationSessionState(status);
  }

  responseWindow(): CoordinationNegotiationResponseWindow {
    return this.status === 'open'
      ? { kind: 'accepting_response' }
      : { kind: 'closed' };
  }

  acceptsResponse(): boolean {
    return this.responseWindow().kind === 'accepting_response';
  }

  resolutionVisibility(): CoordinationNegotiationResolutionVisibility {
    return this.status === 'open'
      ? { kind: 'active' }
      : { kind: 'recent_resolution' };
  }

  appearsInRecentResolution(): boolean {
    return this.resolutionVisibility().kind === 'recent_resolution';
  }

  clientEventType(): CoordinationSessionClientEventType {
    return this.status === 'open' ? 'coordination_updated' : 'coordination_resolved';
  }
}

const RESOLUTION_ACTIONS = new Set<CoordinationDecisionAction>([
  'promote_to_approval',
  'apply_scope_change',
  'request_context',
  'resume_without_approval',
  'reject_and_cancel',
]);

function actionFromResponse(response: unknown): CoordinationDecisionAction | undefined {
  if (!response || typeof response !== 'object') return undefined;
  const optionId = (response as { optionId?: unknown }).optionId;
  return typeof optionId === 'string' && RESOLUTION_ACTIONS.has(optionId as CoordinationDecisionAction)
    ? optionId as CoordinationDecisionAction
    : undefined;
}

export class CoordinationNegotiationSession<TSession extends CoordinationNegotiationSessionSnapshot> {
  private constructor(private readonly session: TSession) {}

  static from<TSession extends CoordinationNegotiationSessionSnapshot>(
    session: TSession,
  ): CoordinationNegotiationSession<TSession> {
    return new CoordinationNegotiationSession(session);
  }

  state(): CoordinationNegotiationSessionState {
    return CoordinationNegotiationSessionState.fromStatus(this.session.status);
  }

  resolve(input: {
    readonly action?: CoordinationDecisionAction;
    readonly rejected?: boolean;
    readonly resolvedAt: number;
  }): TSession {
    return {
      ...this.session,
      status: input.rejected ? 'rejected' : 'resolved',
      recommendedAction: input.action ?? this.session.recommendedAction,
      updatedAt: input.resolvedAt,
      resolvedAt: input.resolvedAt,
      rounds: this.session.rounds.map(round => (
        round.status === 'closed'
          ? round
          : { ...round, status: 'closed' as const, closedAt: input.resolvedAt }
      )),
    } as TSession;
  }

  resolveStep(input: {
    readonly action?: CoordinationDecisionAction;
    readonly rejected?: boolean;
    readonly resolvedAt: number;
  }): CoordinationNegotiationResolutionStep<TSession> {
    if (!this.state().acceptsResponse()) {
      return {
        kind: 'unavailable',
        reason: 'response_window_closed',
      };
    }
    return {
      kind: 'resolved',
      session: this.resolve(input),
    };
  }

  resolvedSession(input: {
    readonly action?: CoordinationDecisionAction;
    readonly rejected?: boolean;
    readonly resolvedAt: number;
  }): TSession | undefined {
    const step = this.resolveStep(input);
    return step.kind === 'resolved' ? step.session : undefined;
  }

  submitResponse(input: {
    readonly responderId: string;
    readonly response: unknown;
    readonly submittedAt: number;
  }): TSession {
    const selectedAction = actionFromResponse(input.response);
    return {
      ...this.session,
      responses: [
        ...this.session.responses,
        {
          id: `${this.session.id}-response-${this.session.responses.length}`,
          responderId: input.responderId,
          response: input.response,
          createdAt: input.submittedAt,
        },
      ],
      recommendedAction: selectedAction ?? this.session.recommendedAction,
      updatedAt: input.submittedAt,
    } as TSession;
  }

  submitResponseStep(input: {
    readonly responderId: string;
    readonly response: unknown;
    readonly submittedAt: number;
  }): CoordinationNegotiationResponseSubmissionStep<TSession> {
    if (!this.state().acceptsResponse()) {
      return {
        kind: 'unavailable',
        reason: 'response_window_closed',
      };
    }
    return {
      kind: 'submitted',
      session: this.submitResponse(input),
    };
  }

  submittedSession(input: {
    readonly responderId: string;
    readonly response: unknown;
    readonly submittedAt: number;
  }): TSession | undefined {
    const step = this.submitResponseStep(input);
    return step.kind === 'submitted' ? step.session : undefined;
  }
}
