import { Injectable } from '@nestjs/common';
import type {
  ApprovalRequestDto,
  PendingWorkspaceApproval,
  ApprovalStatusDto,
} from '../../services/types.js';

export type ApprovalResolution =
  | { outcome: 'missing' }
  | { outcome: 'accepted'; approval: ApprovalRequestDto; pending: PendingWorkspaceApproval }
  | { outcome: 'rejected'; approval: ApprovalRequestDto; pending: PendingWorkspaceApproval };

@Injectable()
export class ApprovalRegistryService {
  private readonly approvalRequests = new Map<string, ApprovalRequestDto>();
  private readonly pendingWorkspaceApprovals = new Map<string, PendingWorkspaceApproval>();

  requestWorkspaceApproval(pending: PendingWorkspaceApproval): ApprovalRequestDto {
    this.approvalRequests.set(pending.approval.id, pending.approval);
    this.pendingWorkspaceApprovals.set(pending.approval.id, pending);
    return pending.approval;
  }

  pendingApprovals(): ApprovalRequestDto[] {
    return [...this.approvalRequests.values()];
  }

  pendingWorkspaceApprovalEntries(): PendingWorkspaceApproval[] {
    return [...this.pendingWorkspaceApprovals.values()];
  }

  getApproval(approvalId: string): ApprovalRequestDto | undefined {
    return this.approvalRequests.get(approvalId);
  }

  getPendingWorkspaceApproval(approvalId: string): PendingWorkspaceApproval | undefined {
    return this.pendingWorkspaceApprovals.get(approvalId);
  }

  updateApproval(
    approval: ApprovalRequestDto,
    patch: Partial<ApprovalRequestDto>,
  ): ApprovalRequestDto {
    const next = { ...approval, ...patch };
    this.approvalRequests.set(next.id, next);
    const pending = this.pendingWorkspaceApprovals.get(next.id);
    if (pending) this.pendingWorkspaceApprovals.set(next.id, { ...pending, approval: next });
    return next;
  }

  resolveWorkspaceApproval(input: {
    approvalId: string;
    approved: boolean;
    resolvedAt: number;
  }): ApprovalResolution {
    const pending = this.pendingWorkspaceApprovals.get(input.approvalId);
    const approval = this.approvalRequests.get(input.approvalId);
    if (!pending || !approval || approval.status !== 'pending') return { outcome: 'missing' };

    const status: ApprovalStatusDto = input.approved ? 'approved' : 'rejected';
    const next = this.updateApproval(approval, {
      status,
      resolvedAt: input.resolvedAt,
    });
    this.pendingWorkspaceApprovals.delete(input.approvalId);
    const nextPending = { ...pending, approval: next };
    return input.approved
      ? { outcome: 'accepted', approval: next, pending: nextPending }
      : { outcome: 'rejected', approval: next, pending: nextPending };
  }

  cancelWorkspaceApprovalsForRun(input: {
    runId: string;
    resolvedAt: number;
  }): ApprovalRequestDto[] {
    const cancelled: ApprovalRequestDto[] = [];
    for (const pending of this.pendingWorkspaceApprovals.values()) {
      if (
        pending.approval.orchestratorRunId === input.runId ||
        pending.approval.subAgentRunId === input.runId
      ) {
        this.pendingWorkspaceApprovals.delete(pending.approval.id);
        cancelled.push(this.updateApproval(pending.approval, {
          status: 'cancelled',
          resolvedAt: input.resolvedAt,
        }));
      }
    }
    return cancelled;
  }
}
