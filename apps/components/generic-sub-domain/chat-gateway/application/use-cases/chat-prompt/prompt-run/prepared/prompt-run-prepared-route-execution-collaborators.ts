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
  type PromptRunRouteAnsweringInput,
  PromptRunRouteAnswering,
} from '../route/prompt-run-route-answering.js';
import {
  type PromptRunStartedResponseInput,
  PromptRunStartedResponse,
} from '../response/prompt-run-started-response.js';
import type { ExecuteBoundedModelLoop } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ContextRequiredWorkflow } from '../../../../ports/outbound/hitl/context-required-workflow.js';

export interface PromptRunStartedPublisher {
  publish(input: PromptRunStartedResponseInput): void;
}

export interface PromptRunRouteAnswerer {
  answer(input: PromptRunRouteAnsweringInput): Promise<void>;
}

export interface PromptRunPreparedRouteExecutionContext {
  readonly startedResponse: PromptRunStartedPublisher;
  readonly routeAnswering: PromptRunRouteAnswerer;
}

export interface PromptRunPreparedRouteExecutionContextInput {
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
  readonly startedResponse?: PromptRunStartedPublisher;
  readonly routeAnswering?: PromptRunRouteAnswerer;
}

export const createPromptRunPreparedRouteExecutionContext = (
  input: PromptRunPreparedRouteExecutionContextInput,
): PromptRunPreparedRouteExecutionContext => ({
  startedResponse: input.startedResponse ?? PromptRunStartedResponse.from({
    clientPublisher: input.clientPublisher,
  }),
  routeAnswering: input.routeAnswering ?? PromptRunRouteAnswering.from({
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
  }),
});
