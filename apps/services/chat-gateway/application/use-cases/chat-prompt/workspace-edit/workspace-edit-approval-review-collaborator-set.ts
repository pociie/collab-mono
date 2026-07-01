import {
  WorkspaceEditApprovalGateResponse,
} from './workspace-edit-approval-gate-response.js';
import {
  WorkspaceEditApprovalNegotiationOpening,
} from './workspace-edit-approval-negotiation-opening.js';
import {
  WorkspaceEditApprovalRequestReadiness,
} from './workspace-edit-approval-request-readiness.js';
import {
  WorkspaceEditApprovalWaitingResponse,
} from './workspace-edit-approval-waiting-response.js';
import {
  WorkspaceEditConsensusGateResponse,
} from './workspace-edit-consensus-gate-response.js';
import {
  WorkspaceEditDynamicWorkflowReview,
} from './workspace-edit-dynamic-workflow-review.js';
import {
  WorkspaceEditPlanningReviewResponse,
} from './workspace-edit-planning-review-response.js';
import type {
  WorkspaceEditApprovalGatePublisher,
  WorkspaceEditApprovalNegotiationStarter,
  WorkspaceEditApprovalRequest,
  WorkspaceEditApprovalRequestFactoryInput,
  WorkspaceEditApprovalReviewCollaboratorContext,
  WorkspaceEditApprovalReviewCollaborators,
  WorkspaceEditApprovalWaitingPublisher,
  WorkspaceEditConsensusGatePublisher,
  WorkspaceEditDynamicWorkflowReviewer,
  WorkspaceEditPlanningReviewPublisher,
} from './workspace-edit-approval-review-collaboration-types.js';

export class WorkspaceEditApprovalReviewCollaboratorSet {
  private constructor(
    private readonly context: WorkspaceEditApprovalReviewCollaboratorContext,
    private readonly overrides: WorkspaceEditApprovalReviewCollaborators,
  ) {}

  static from(
    context: WorkspaceEditApprovalReviewCollaboratorContext,
    overrides: WorkspaceEditApprovalReviewCollaborators,
  ): WorkspaceEditApprovalReviewCollaboratorSet {
    return new WorkspaceEditApprovalReviewCollaboratorSet(context, overrides);
  }

  planningReviewResponse(): WorkspaceEditPlanningReviewPublisher {
    return this.overrides.planningReviewResponse
      ?? WorkspaceEditPlanningReviewResponse.from({
        client: this.context.client,
        runs: this.context.runs,
      });
  }

  dynamicWorkflowReview(): WorkspaceEditDynamicWorkflowReviewer {
    return this.overrides.dynamicWorkflowReview
      ?? WorkspaceEditDynamicWorkflowReview.from({
        client: this.context.client,
        runs: this.context.runs,
        prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
        prepareCompanionAgentTurn: this.context.prepareCompanionAgentTurn,
        generateAgentReply: this.context.generateAgentReply,
      });
  }

  consensusGateResponse(): WorkspaceEditConsensusGatePublisher {
    return this.overrides.consensusGateResponse
      ?? WorkspaceEditConsensusGateResponse.from({
        client: this.context.client,
        runs: this.context.runs,
        mergeDynamicWorkflowConsensus: this.context.mergeDynamicWorkflowConsensus,
      });
  }

  approvalNegotiationOpening(): WorkspaceEditApprovalNegotiationStarter {
    return this.overrides.approvalNegotiationOpening
      ?? WorkspaceEditApprovalNegotiationOpening.from({
        runNegotiationSession: this.context.runNegotiationSession,
        negotiations: this.context.negotiations,
        runs: this.context.runs,
        clientPublisher: this.context.clientPublisher,
        client: this.context.client,
      });
  }

  approvalGateResponse(): WorkspaceEditApprovalGatePublisher {
    return this.overrides.approvalGateResponse
      ?? WorkspaceEditApprovalGateResponse.from({
        client: this.context.client,
        runs: this.context.runs,
        clientPublisher: this.context.clientPublisher,
      });
  }

  approvalRequest(
    input: WorkspaceEditApprovalRequestFactoryInput,
  ): WorkspaceEditApprovalRequest {
    return this.overrides.approvalRequestFactory
      ? this.overrides.approvalRequestFactory(input)
      : WorkspaceEditApprovalRequestReadiness.from(input).approvalRequest();
  }

  approvalWaitingResponse(): WorkspaceEditApprovalWaitingPublisher {
    return this.overrides.approvalWaitingResponse
      ?? WorkspaceEditApprovalWaitingResponse.from({
        client: this.context.client,
        approvals: this.context.approvals,
        runs: this.context.runs,
        clientPublisher: this.context.clientPublisher,
      });
  }
}
