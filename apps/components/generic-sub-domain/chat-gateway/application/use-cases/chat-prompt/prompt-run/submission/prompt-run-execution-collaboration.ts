import type {
  RouteAnswerPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  PromptRunRouteAnsweringCollaboration,
} from '../../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import type {
  AgentRuntimeDriverFactoryPort,
} from '../../../../ports/outbound/runtime/runtime-model-client.js';
import type {
  HandoffReloadRequestStore,
} from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  MergeDynamicWorkflowConsensus,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
  PrepareRuntimeExecution,
  RunNegotiationSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunApprovals,
} from '../collaboration/prompt-run-approval-collaborations.js';
import type {
  NegotiationSessions,
} from '../collaboration/prompt-run-negotiation-collaborations.js';
import {
  type PromptRunExecutionStart,
  PromptRunPreparedRouteExecution,
} from '../prepared/prompt-run-prepared-route-execution.js';
import type { ExecuteBoundedModelLoop } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ContextRequiredWorkflow } from '../../../../ports/outbound/hitl/context-required-workflow.js';

export interface PromptRunExecutionCollaborationInput {
  readonly approvals: PromptRunApprovals;
  readonly negotiations: NegotiationSessions;
  readonly runs: PromptRunRouteAnsweringCollaboration;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly clientPublisher: RouteAnswerPublisher;
  readonly handoffReloadRequests: HandoffReloadRequestStore;
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly runNegotiationSession: RunNegotiationSession;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
  readonly contextRequiredWorkflow: ContextRequiredWorkflow;
}

export class PromptRunExecutionCollaboration {
  private constructor(private readonly execution: PromptRunPreparedRouteExecution) {}

  static from(input: PromptRunExecutionCollaborationInput): PromptRunExecutionCollaboration {
    return new PromptRunExecutionCollaboration(PromptRunPreparedRouteExecution.from({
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
    }));
  }

  start(input: PromptRunExecutionStart): Promise<void> {
    return this.execution.start(input);
  }
}
