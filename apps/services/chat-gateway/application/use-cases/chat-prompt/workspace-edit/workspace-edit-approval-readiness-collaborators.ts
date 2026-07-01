import type {
  ChatPromptClientConnectionPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  GenerateAgentReply,
  GenerateStructuredOutput,
  MergeDynamicWorkflowConsensus,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
  PrepareRuntimeExecution,
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  WorkspaceEditApprovalPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  WorkspaceEditApprovalReadinessCollaboration,
} from '../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import type {
  ApprovalRequests,
} from '../prompt-run/collaboration/prompt-run-approval-collaborations.js';
import type {
  NegotiationSessions,
} from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import {
  type WorkspaceEditAccessBoundaryResolutionInput,
  WorkspaceEditAccessBoundaryResolution,
} from './workspace-edit-access-boundary-resolution.js';
import {
  type WorkspaceEditApprovalReviewInput,
  WorkspaceEditApprovalReview,
} from './workspace-edit-approval-review.js';
import {
  type WorkspaceEditPlanningPreparationInput,
  type WorkspaceEditPlanningPreparationResult,
  WorkspaceEditPlanningPreparation,
} from './workspace-edit-planning-preparation.js';

export interface WorkspaceEditApprovalReadinessDependencies {
  readonly approvals: ApprovalRequests;
  readonly negotiations: NegotiationSessions;
  readonly runs: WorkspaceEditApprovalReadinessCollaboration;
  readonly clientPublisher: WorkspaceEditApprovalPublisher;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
}

export interface WorkspaceEditAccessBoundaryResolver {
  resolve(input: WorkspaceEditAccessBoundaryResolutionInput): SubAgentRun;
}

export interface WorkspaceEditPlanningPreparer {
  prepare(input: WorkspaceEditPlanningPreparationInput): Promise<WorkspaceEditPlanningPreparationResult>;
}

export interface WorkspaceEditApprovalReviewer {
  conduct(input: WorkspaceEditApprovalReviewInput): Promise<void>;
}

export interface WorkspaceEditApprovalReadinessContext {
  readonly client: ChatPromptClientConnectionPort;
  readonly accessBoundaryResolution: WorkspaceEditAccessBoundaryResolver;
  readonly planningPreparation: WorkspaceEditPlanningPreparer;
  readonly approvalReview: WorkspaceEditApprovalReviewer;
}

export interface WorkspaceEditApprovalReadinessContextInput
  extends WorkspaceEditApprovalReadinessDependencies {
  readonly client: ChatPromptClientConnectionPort;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly generateAgentReply: GenerateAgentReply;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly promptRunLookup: PromptRunLookup;
  readonly accessBoundaryResolution?: WorkspaceEditAccessBoundaryResolver;
  readonly planningPreparation?: WorkspaceEditPlanningPreparer;
  readonly approvalReview?: WorkspaceEditApprovalReviewer;
}

export const createWorkspaceEditApprovalReadinessContext = (
  input: WorkspaceEditApprovalReadinessContextInput,
): WorkspaceEditApprovalReadinessContext => ({
  client: input.client,
  accessBoundaryResolution: input.accessBoundaryResolution ?? WorkspaceEditAccessBoundaryResolution.from({
    client: input.client,
    runs: input.runs,
    runNegotiationSession: input.runNegotiationSession,
    negotiations: input.negotiations,
    clientPublisher: input.clientPublisher,
  }),
  planningPreparation: input.planningPreparation ?? WorkspaceEditPlanningPreparation.from({
    client: input.client,
    runs: input.runs,
    promptRunLookup: input.promptRunLookup,
    runNegotiationSession: input.runNegotiationSession,
    negotiations: input.negotiations,
    clientPublisher: input.clientPublisher,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    evaluateSufficiency: input.evaluateSufficiency,
    handoffReloadRequests: input.handoffReloadRequests,
    generateStructuredOutput: input.generateStructuredOutput,
  }),
  approvalReview: input.approvalReview ?? WorkspaceEditApprovalReview.from({
    client: input.client,
    approvals: input.approvals,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
    prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
    generateAgentReply: input.generateAgentReply,
    mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
    runNegotiationSession: input.runNegotiationSession,
  }),
});
