import type {
  WorkspaceEditApprovalResolutionCommand,
  WorkspaceEditApprovalResolution,
  WorkspaceEditApprovalRequest,
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import {
  CoordinationApprovalSettlement,
} from '../../../../domain/coordination/index.js';
import type {
  CoordinationApprovalDecision,
} from '../../../ports/inbound/chat-conversation-use-case-ports.js';
import type {
  ResolveWorkspaceApprovalRequest,
} from '../../../ports/inbound/workspace-approval-resolution-request-ports.js';

export interface WorkspaceApprovalResolutionRequests {
  getPendingWorkspaceEditApproval(approvalId: string): PendingWorkspaceEditApproval | undefined;
  resolveWorkspaceApproval(input: WorkspaceEditApprovalResolutionCommand): WorkspaceEditApprovalResolution;
}

export interface WorkspaceApprovalCoordinationSettlementRequest {
  readonly approvalId: string;
  readonly executionId: string;
  readonly approved: boolean;
  readonly settledAt?: Date;
}

export interface WorkspaceApprovalCoordinationSettlements {
  settle(input: WorkspaceApprovalCoordinationSettlementRequest): CoordinationApprovalDecision;
}

export interface WorkspaceApprovalResolutionEvents {
  accepted(input: {
    approval: WorkspaceEditApprovalRequest;
    pending: PendingWorkspaceEditApproval;
    decision: Extract<CoordinationApprovalDecision, { kind: 'coordination_resolved' }>;
  }): void;
  rejected(input: {
    approval: WorkspaceEditApprovalRequest;
    pending: PendingWorkspaceEditApproval;
    decision: Extract<CoordinationApprovalDecision, { kind: 'coordination_rejected' }>;
  }): void;
}

export class WorkspaceApprovalResolutionRequestWorkflowService implements ResolveWorkspaceApprovalRequest {
  constructor(
    private readonly approvals: WorkspaceApprovalResolutionRequests,
    private readonly coordinationSettlements: WorkspaceApprovalCoordinationSettlements,
    private readonly events: WorkspaceApprovalResolutionEvents,
  ) {}

  resolve(request: WorkspaceEditApprovalResolutionCommand): WorkspaceEditApprovalResolution {
    const pending = this.approvals.getPendingWorkspaceEditApproval(request.approvalId);
    const decision = pending
      ? this.coordinationSettlements.settle({
          approvalId: request.approvalId,
          executionId: pending.approval.subAgentRunId,
          approved: request.approved,
          settledAt: new Date(request.resolvedAt),
        })
      : undefined;

    const resolution = this.approvals.resolveWorkspaceApproval(request);
    if (resolution.outcome === 'accepted') {
      const resolvedDecision = CoordinationApprovalSettlement.from(decision).resolved();
      if (!resolvedDecision) return resolution;
      this.events.accepted({
        approval: resolution.approval,
        pending: resolution.pending,
        decision: resolvedDecision,
      });
    }
    if (resolution.outcome === 'rejected') {
      const rejectedDecision = CoordinationApprovalSettlement.from(decision).rejected();
      if (!rejectedDecision) return resolution;
      this.events.rejected({
        approval: resolution.approval,
        pending: resolution.pending,
        decision: rejectedDecision,
      });
    }
    return resolution;
  }
}
