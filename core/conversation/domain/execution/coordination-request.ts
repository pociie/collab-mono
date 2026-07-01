import type { AdjustmentProposal } from '@collab/engine';
import type {
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
} from './workflow-control-surface.js';

export type CoordinationRequestKind =
  | 'permission_gate'
  | 'context_request'
  | 'agent_disagreement'
  | 'scope_adjustment'
  | 'tool_policy_adjustment'
  | 'handoff_review';

export type CoordinationRequestStatus =
  | 'open'
  | 'resolved'
  | 'rejected'
  | 'expired';

export type CoordinationRequiredDecision =
  | 'user'
  | 'orchestrator'
  | 'quorum'
  | 'single_agent';

export type AgentCoordinationStance =
  | 'approve'
  | 'reject'
  | 'request_context'
  | 'modify_scope'
  | 'defer';

export type CoordinationResolutionAction =
  | 'promote_to_approval'
  | 'apply_scope_change'
  | 'request_context'
  | 'resume_without_approval'
  | 'reject_and_cancel';

export interface AgentCoordinationProposal {
  readonly id: string;
  readonly agentRunId: string;
  readonly agentLabel: string;
  readonly stance: AgentCoordinationStance;
  readonly confidence: number;
  readonly rationale: string;
  readonly requestedPermissions?: readonly string[];
  readonly suggestedChanges?: unknown;
  readonly risks?: readonly string[];
  readonly traceEventIds?: readonly string[];
  readonly createdAt: number;
}

export interface CoordinationResponse {
  readonly id: string;
  readonly responderId: string;
  readonly response: unknown;
  readonly createdAt: number;
}

export interface CoordinationRequest {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunIds: readonly string[];
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly kind: CoordinationRequestKind;
  readonly status: CoordinationRequestStatus;
  readonly title: string;
  readonly summary: string;
  readonly requiredDecision: CoordinationRequiredDecision;
  readonly proposals: readonly AgentCoordinationProposal[];
  readonly responses: readonly CoordinationResponse[];
  readonly recommendedAction: CoordinationResolutionAction;
  readonly controlSurface?: WorkflowControlSurface;
  readonly artifactExpectations?: readonly WorkflowArtifactExpectation[];
  readonly adjustment?: AdjustmentProposal;
  readonly adjustmentRequestId?: string;
  readonly approvalRequestId?: string;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly resolvedAt?: number;
}

export interface CoordinationResolution {
  readonly coordinationId: string;
  readonly action: CoordinationResolutionAction;
  readonly selectedProposalIds: readonly string[];
  readonly response?: unknown;
  readonly resolvedBy: {
    readonly kind: 'user' | 'orchestrator' | 'policy';
    readonly id: string;
  };
}

export type CoordinationSettlementStateSnapshot = {
  readonly coordinationId: string;
  readonly status: CoordinationRequestStatus;
  readonly recommendedAction: CoordinationResolutionAction;
  readonly proposalCount: number;
  readonly responseCount: number;
  readonly resolvedAt?: number;
};

export class CoordinationSettlementState {
  private constructor(private readonly snapshot: CoordinationSettlementStateSnapshot) {}

  static from(coordination: CoordinationRequest): CoordinationSettlementState {
    return new CoordinationSettlementState({
      coordinationId: coordination.id,
      status: coordination.status,
      recommendedAction: coordination.recommendedAction,
      proposalCount: coordination.proposals.length,
      responseCount: coordination.responses.length,
      resolvedAt: coordination.resolvedAt,
    });
  }

  isOpen(): boolean {
    return this.snapshot.status === 'open';
  }

  isResolved(): boolean {
    return this.snapshot.status === 'resolved';
  }

  isRejected(): boolean {
    return this.snapshot.status === 'rejected';
  }

  toSnapshot(): CoordinationSettlementStateSnapshot {
    return { ...this.snapshot };
  }
}

const cloneProposal = (
  proposal: AgentCoordinationProposal,
): AgentCoordinationProposal => ({
  ...proposal,
  requestedPermissions: proposal.requestedPermissions
    ? [...proposal.requestedPermissions]
    : undefined,
  risks: proposal.risks ? [...proposal.risks] : undefined,
  traceEventIds: proposal.traceEventIds ? [...proposal.traceEventIds] : undefined,
});

const cloneResponse = (response: CoordinationResponse): CoordinationResponse => ({
  ...response,
});

const cloneCoordination = (
  coordination: CoordinationRequest,
): CoordinationRequest => ({
  ...coordination,
  subAgentRunIds: [...coordination.subAgentRunIds],
  proposals: coordination.proposals.map(cloneProposal),
  responses: coordination.responses.map(cloneResponse),
  artifactExpectations: coordination.artifactExpectations
    ? [...coordination.artifactExpectations]
    : undefined,
});

export class Coordination {
  private constructor(private readonly snapshot: CoordinationRequest) {}

  static open(input: CoordinationRequest): Coordination {
    return new Coordination({
      ...cloneCoordination(input),
      status: 'open',
    });
  }

  static fromSnapshot(coordination: CoordinationRequest): Coordination {
    return new Coordination(cloneCoordination(coordination));
  }

  settlementState(): CoordinationSettlementState {
    return CoordinationSettlementState.from(this.snapshot);
  }

  isOpen(): boolean {
    return this.settlementState().isOpen();
  }

  isResolved(): boolean {
    return this.settlementState().isResolved();
  }

  isRejected(): boolean {
    return this.settlementState().isRejected();
  }

  addProposal(proposal: AgentCoordinationProposal): Coordination {
    if (!this.isOpen()) return this;
    return new Coordination({
      ...this.snapshot,
      proposals: [...this.snapshot.proposals, cloneProposal(proposal)],
      updatedAt: Math.max(this.snapshot.updatedAt, proposal.createdAt),
    });
  }

  submitResponse(response: CoordinationResponse): Coordination {
    if (!this.isOpen()) return this;
    return new Coordination({
      ...this.snapshot,
      responses: [...this.snapshot.responses, cloneResponse(response)],
      updatedAt: Math.max(this.snapshot.updatedAt, response.createdAt),
    });
  }

  resolve(resolution: CoordinationResolution, resolvedAt: number): Coordination {
    if (!this.isOpen()) return this;
    return new Coordination({
      ...this.snapshot,
      status: resolution.action === 'reject_and_cancel' ? 'rejected' : 'resolved',
      recommendedAction: resolution.action,
      responses: resolution.response === undefined
        ? this.snapshot.responses
        : [
            ...this.snapshot.responses,
            {
              id: `${this.snapshot.id}-resolution-response`,
              responderId: resolution.resolvedBy.id,
              response: resolution.response,
              createdAt: resolvedAt,
            },
          ],
      updatedAt: resolvedAt,
      resolvedAt,
    });
  }

  toSnapshot(): CoordinationRequest {
    return cloneCoordination(this.snapshot);
  }
}

export function coordinationOpened(input: CoordinationRequest): CoordinationRequest {
  return Coordination.open(input).toSnapshot();
}

export function coordinationProposalAdded(
  coordination: CoordinationRequest,
  proposal: AgentCoordinationProposal,
): CoordinationRequest {
  if (coordination.status !== 'open') return coordination;
  return Coordination.fromSnapshot(coordination)
    .addProposal(proposal)
    .toSnapshot();
}

export function coordinationResponseSubmitted(
  coordination: CoordinationRequest,
  response: CoordinationResponse,
): CoordinationRequest {
  if (coordination.status !== 'open') return coordination;
  return Coordination.fromSnapshot(coordination)
    .submitResponse(response)
    .toSnapshot();
}

export function coordinationResolved(
  coordination: CoordinationRequest,
  resolution: CoordinationResolution,
  resolvedAt: number,
): CoordinationRequest {
  if (coordination.status !== 'open') return coordination;
  return Coordination.fromSnapshot(coordination)
    .resolve(resolution, resolvedAt)
    .toSnapshot();
}
