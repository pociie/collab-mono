import type {
  AgentRuntimeDriverFactoryPort,
} from '../../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  RouteAnswerPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  HandoffReloadRequestStore,
} from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
  PrepareRuntimeExecution,
  MergeDynamicWorkflowConsensus,
  RunNegotiationSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  NegotiationSessions,
} from '../collaboration/prompt-run-negotiation-collaborations.js';
import type {
  PromptRunApprovals,
} from '../collaboration/prompt-run-approval-collaborations.js';
import type {
  PromptRunRouteAnsweringCollaboration,
} from '../../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import {
  answerModelReply,
  type AnswerModelReplyInput,
} from '../../model-reply/model-reply-response.js';
import {
  answerStatusReport,
  type AnswerStatusReportInput,
} from '../../status-report/status-report-response.js';
import {
  prepareWorkspaceEditApprovalReadiness,
  type PrepareWorkspaceEditApprovalReadinessInput,
} from '../../workspace-edit/workspace-edit-approval-readiness.js';
import type { ExecuteBoundedModelLoop } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ContextRequiredWorkflow } from '../../../../ports/outbound/hitl/context-required-workflow.js';

export interface StatusReportAnswerer {
  (input: AnswerStatusReportInput): Promise<void>;
}

export interface ModelReplyAnswerer {
  (input: AnswerModelReplyInput): Promise<void>;
}

export interface WorkspaceEditApprovalReadinessPreparer {
  (input: PrepareWorkspaceEditApprovalReadinessInput): Promise<void>;
}

export interface PromptRunRouteAnsweringContext {
  readonly approvals: PromptRunApprovals;
  readonly negotiations: NegotiationSessions;
  readonly runs: PromptRunRouteAnsweringCollaboration;
  readonly clientPublisher: RouteAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly handoffReloadRequests: HandoffReloadRequestStore;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly contextRequiredWorkflow: ContextRequiredWorkflow;
  readonly answerStatus: StatusReportAnswerer;
  readonly prepareWorkspaceEditApproval: WorkspaceEditApprovalReadinessPreparer;
  readonly answerModel: ModelReplyAnswerer;
}

export interface PromptRunRouteAnsweringContextInput {
  readonly approvals: PromptRunApprovals;
  readonly negotiations: NegotiationSessions;
  readonly runs: PromptRunRouteAnsweringCollaboration;
  readonly clientPublisher: RouteAnswerPublisher;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly handoffReloadRequests: HandoffReloadRequestStore;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly contextRequiredWorkflow: ContextRequiredWorkflow;
  readonly answerStatus?: StatusReportAnswerer;
  readonly prepareWorkspaceEditApproval?: WorkspaceEditApprovalReadinessPreparer;
  readonly answerModel?: ModelReplyAnswerer;
}

export const createPromptRunRouteAnsweringContext = (
  input: PromptRunRouteAnsweringContextInput,
): PromptRunRouteAnsweringContext => ({
  approvals: input.approvals,
  negotiations: input.negotiations,
  runs: input.runs,
  clientPublisher: input.clientPublisher,
  agentRuntimeDriverFactory: input.agentRuntimeDriverFactory,
  prepareRuntimeExecution: input.prepareRuntimeExecution,
  prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
  prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
  mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
  runNegotiationSession: input.runNegotiationSession,
  handoffReloadRequests: input.handoffReloadRequests,
  executeBoundedModelLoop: input.executeBoundedModelLoop,
  contextRequiredWorkflow: input.contextRequiredWorkflow,
  answerStatus: input.answerStatus ?? answerStatusReport,
  prepareWorkspaceEditApproval: input.prepareWorkspaceEditApproval ?? prepareWorkspaceEditApprovalReadiness,
  answerModel: input.answerModel ?? answerModelReply,
});
