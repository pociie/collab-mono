import type { CoordinationApprovalDecision } from '../../../../application/ports/inbound/chat-conversation-use-case-ports.js';
import type {
  PendingWorkspaceEditApproval,
  WorkspaceEditApprovalRequest,
} from '../../../../domain/prompt-run/index.js';

export class WorkspaceApprovalAcceptedEvent {
  constructor(readonly payload: {
    approval: WorkspaceEditApprovalRequest;
    pending: PendingWorkspaceEditApproval;
    decision: Extract<CoordinationApprovalDecision, { kind: 'coordination_resolved' }>;
  }) {}
}

export class WorkspaceApprovalRejectedEvent {
  constructor(readonly payload: {
    approval: WorkspaceEditApprovalRequest;
    pending: PendingWorkspaceEditApproval;
    decision: Extract<CoordinationApprovalDecision, { kind: 'coordination_rejected' }>;
  }) {}
}
