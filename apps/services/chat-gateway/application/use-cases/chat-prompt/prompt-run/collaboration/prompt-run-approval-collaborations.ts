import type {
  WorkspaceEditApprovalRequest,
  PendingWorkspaceEditApproval,
} from '../../../../../domain/prompt-run/index.js';

export interface ApprovalRequests {
  requestWorkspaceApproval(pending: PendingWorkspaceEditApproval): WorkspaceEditApprovalRequest;
}

export interface ApprovalQueue {
  pendingApprovals(): readonly WorkspaceEditApprovalRequest[];
}

export interface PromptRunApprovals extends ApprovalRequests, ApprovalQueue {}
