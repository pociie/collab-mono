import type { CoordinationApprovalDecision } from '@collab/feature-conversation';
import type { ApprovalRequestDto, PendingWorkspaceApproval } from '../../../../application/services/types.js';

export class WorkspaceApprovalAcceptedEvent {
  constructor(readonly payload: {
    approval: ApprovalRequestDto;
    pending: PendingWorkspaceApproval;
    decision: Extract<CoordinationApprovalDecision, { kind: 'coordination_resolved' }>;
  }) {}
}

export class WorkspaceApprovalRejectedEvent {
  constructor(readonly payload: {
    approval: ApprovalRequestDto;
    pending: PendingWorkspaceApproval;
    decision: Extract<CoordinationApprovalDecision, { kind: 'coordination_rejected' }>;
  }) {}
}
