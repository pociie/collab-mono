import type {
  ConsensusGateTraceCollaboration,
  RunCancellationDecisionReader,
  RunCancellationReader,
  RunGateSettlementCollaboration,
  RunFailureCollaboration,
  RunTraceCollaboration,
  RunTransitionCollaboration,
  ManifestRecordingCollaboration,
  SubAgentReasoningTraceCollaboration,
  SubAgentRunOpeningCollaboration,
  SubAgentRunTraceCollaboration,
  SubAgentRunWriter,
} from './run-state-collaboration.js';
import type {
  DynamicWorkflowCompanionExecutionCollaboration,
  DynamicWorkflowRunMaterializationCollaboration,
  ModelReplyResponseCollaboration,
  StatusReportResponseCollaboration,
} from './run-response-collaboration.js';

export interface WorkspaceEditDynamicWorkflowReviewCollaboration
  extends DynamicWorkflowRunMaterializationCollaboration,
    DynamicWorkflowCompanionExecutionCollaboration {}
export interface WorkspaceEditPlanningPreparationCollaboration
  extends SubAgentRunOpeningCollaboration,
    RunTraceCollaboration,
    ManifestRecordingCollaboration,
    RunFailureCollaboration,
    SubAgentReasoningTraceCollaboration {}
export interface WorkspaceEditAccessBoundaryCollaboration
  extends SubAgentRunOpeningCollaboration, RunGateSettlementCollaboration {}
export interface WorkspaceEditApprovalReviewCollaboration
  extends SubAgentRunWriter,
    SubAgentRunTraceCollaboration,
    RunTransitionCollaboration,
    ConsensusGateTraceCollaboration,
    WorkspaceEditDynamicWorkflowReviewCollaboration,
    RunCancellationReader,
    RunCancellationDecisionReader {}
export interface WorkspaceEditApprovalReadinessCollaboration
  extends WorkspaceEditAccessBoundaryCollaboration,
    WorkspaceEditPlanningPreparationCollaboration,
    WorkspaceEditApprovalReviewCollaboration {}
export interface PromptRunRouteAnsweringCollaboration
  extends StatusReportResponseCollaboration,
    ModelReplyResponseCollaboration,
    WorkspaceEditApprovalReadinessCollaboration {}
