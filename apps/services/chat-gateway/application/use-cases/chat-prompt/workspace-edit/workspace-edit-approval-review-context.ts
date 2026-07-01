import type {
  WorkspaceEditApprovalReviewCollaboration,
} from '../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import {
  WorkspaceEditApprovalReviewCollaboratorSet,
  type WorkspaceEditApprovalReviewCollaboratorContext,
  type WorkspaceEditApprovalReviewCollaborators,
} from './workspace-edit-approval-review-collaborators.js';

export interface WorkspaceEditApprovalReviewContext {
  readonly runs: WorkspaceEditApprovalReviewCollaboration;
  readonly collaborators: WorkspaceEditApprovalReviewCollaboratorSet;
}

export interface WorkspaceEditApprovalReviewContextInput
  extends WorkspaceEditApprovalReviewCollaboratorContext,
    WorkspaceEditApprovalReviewCollaborators {}

export const createWorkspaceEditApprovalReviewContext = (
  input: WorkspaceEditApprovalReviewContextInput,
): WorkspaceEditApprovalReviewContext => {
  const {
    planningReviewResponse,
    dynamicWorkflowReview,
    consensusGateResponse,
    approvalNegotiationOpening,
    approvalGateResponse,
    approvalWaitingResponse,
    approvalRequestFactory,
    ...context
  } = input;

  return {
    runs: context.runs,
    collaborators: WorkspaceEditApprovalReviewCollaboratorSet.from(context, {
      planningReviewResponse,
      dynamicWorkflowReview,
      consensusGateResponse,
      approvalNegotiationOpening,
      approvalGateResponse,
      approvalWaitingResponse,
      approvalRequestFactory,
    }),
  };
};
