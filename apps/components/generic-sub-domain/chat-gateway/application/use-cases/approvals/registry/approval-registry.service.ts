import type {
  WorkspaceEditApprovalResolution,
  WorkspaceEditApprovalRequest,
  PendingWorkspaceEditApproval,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalRequestLifecycle,
} from '../../../../domain/prompt-run/index.js';

export class ApprovalRegistryService {
  private readonly approvalRequests = new Map<string, WorkspaceEditApprovalRequest>();
  private readonly pendingWorkspaceApprovals = new Map<string, PendingWorkspaceEditApproval>();

  requestWorkspaceApproval(pending: PendingWorkspaceEditApproval): WorkspaceEditApprovalRequest {
    this.approvalRequests.set(pending.approval.id, pending.approval);
    this.pendingWorkspaceApprovals.set(pending.approval.id, pending);
    return pending.approval;
  }

  pendingApprovals(): readonly WorkspaceEditApprovalRequest[] {
    return [...this.approvalRequests.values()];
  }

  pendingWorkspaceApprovalEntries(): readonly PendingWorkspaceEditApproval[] {
    return [...this.pendingWorkspaceApprovals.values()];
  }

  getApproval(approvalId: string): WorkspaceEditApprovalRequest | undefined {
    return this.approvalRequests.get(approvalId);
  }

  getPendingWorkspaceEditApproval(approvalId: string): PendingWorkspaceEditApproval | undefined {
    return this.pendingWorkspaceApprovals.get(approvalId);
  }

  resolveWorkspaceApproval(input: {
    approvalId: string;
    approved: boolean;
    resolvedAt: number;
  }): WorkspaceEditApprovalResolution {
    const pending = this.pendingWorkspaceApprovals.get(input.approvalId);
    const approval = this.approvalRequests.get(input.approvalId);
    const resolution = WorkspaceEditApprovalRequestLifecycle.resolvePending({
      pending,
      approval,
      approved: input.approved,
      resolvedAt: input.resolvedAt,
    });
    if (resolution.outcome === 'missing') return resolution;

    const next = this.storeApproval(resolution.approval);
    this.pendingWorkspaceApprovals.delete(input.approvalId);
    return resolution.outcome === 'accepted'
      ? { outcome: 'accepted', approval: next, pending: resolution.pending }
      : { outcome: 'rejected', approval: next, pending: resolution.pending };
  }

  cancelWorkspaceApprovalsForRun(input: {
    runId: string;
    resolvedAt: number;
  }): readonly WorkspaceEditApprovalRequest[] {
    const cancelled: WorkspaceEditApprovalRequest[] = [];
    for (const pending of this.pendingWorkspaceApprovals.values()) {
      const approval = WorkspaceEditApprovalRequestLifecycle
        .from(pending.approval)
        .cancelledApproval(input);
      if (!approval) continue;

      this.pendingWorkspaceApprovals.delete(approval.id);
      cancelled.push(this.storeApproval(approval));
    }
    return cancelled;
  }

  private storeApproval(approval: WorkspaceEditApprovalRequest): WorkspaceEditApprovalRequest {
    this.approvalRequests.set(approval.id, approval);
    const pending = this.pendingWorkspaceApprovals.get(approval.id);
    if (pending) this.pendingWorkspaceApprovals.set(approval.id, { ...pending, approval });
    return approval;
  }
}
