import type {
  WorkspaceEditApprovalRequest,
} from '../../../domain/prompt-run/index.js';
import type {
  CoordinationRequest,
  CoordinationNegotiationSessionRecord,
} from '../../../domain/coordination/index.js';
import type {
  ClientSocketEvent,
} from './client-socket-event.js';
import type {
  ContextRequiredRequest,
} from '../../../application/ports/outbound/hitl/context-required-workflow.js';

export class ChatCoordinationSocketEvents {
  static approvalRequested(approval: WorkspaceEditApprovalRequest): ClientSocketEvent {
    return {
      event: 'approval_requested',
      payload: { approval },
    };
  }

  static approvalUpdated(approval: WorkspaceEditApprovalRequest): ClientSocketEvent {
    return {
      event: 'approval_updated',
      payload: { approval },
    };
  }

  static negotiationSessionStarted(session: CoordinationNegotiationSessionRecord): ClientSocketEvent {
    return {
      event: 'negotiation_session_started',
      payload: { session },
    };
  }

  static negotiationSessionUpdated(session: CoordinationNegotiationSessionRecord): ClientSocketEvent {
    return {
      event: 'negotiation_session_updated',
      payload: { session },
    };
  }

  static coordinationRequested(coordination: CoordinationRequest): ClientSocketEvent {
    return {
      event: 'coordination_requested',
      payload: { coordination },
    };
  }

  static coordinationUpdated(coordination: CoordinationRequest): ClientSocketEvent {
    return {
      event: 'coordination_updated',
      payload: { coordination },
    };
  }

  static coordinationResolved(coordination: CoordinationRequest): ClientSocketEvent {
    return {
      event: 'coordination_resolved',
      payload: { coordination },
    };
  }

  static contextRequired(request: ContextRequiredRequest): ClientSocketEvent {
    return {
      event: 'context_required',
      payload: { request },
    };
  }
}
