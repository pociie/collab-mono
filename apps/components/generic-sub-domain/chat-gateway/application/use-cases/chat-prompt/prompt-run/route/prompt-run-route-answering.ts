import type { PromptRouteAnswerTargetSource } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunRouteExecutionHandoff } from './prompt-run-route-execution-handoff.js';
import { PromptRouteAnswerTarget } from '../../../../../domain/prompt-run/index.js';
import {
  createPromptRunRouteAnsweringContext,
  type PromptRunRouteAnsweringContext,
  type PromptRunRouteAnsweringContextInput,
} from './prompt-run-route-answering-collaborators.js';

export type {
  ModelReplyAnswerer,
  PromptRunRouteAnsweringContext,
  PromptRunRouteAnsweringContextInput,
  StatusReportAnswerer,
  WorkspaceEditApprovalReadinessPreparer,
} from './prompt-run-route-answering-collaborators.js';

export class PromptRunRouteAnswering {
  private constructor(private readonly context: PromptRunRouteAnsweringContext) {}

  static from(input: PromptRunRouteAnsweringContextInput): PromptRunRouteAnswering {
    return new PromptRunRouteAnswering(createPromptRunRouteAnsweringContext(input));
  }

  async answer(input: PromptRunRouteAnsweringInput): Promise<void> {
    const target = PromptRouteAnswerTarget.fromPromptRoute(input.promptRoute);

    switch (target.kind) {
      case 'status_report':
        await this.context.answerStatus({
          approvals: this.context.approvals,
          negotiations: this.context.negotiations,
          runs: this.context.runs,
          clientPublisher: this.context.clientPublisher,
          agentRuntimeDriverFactory: this.context.agentRuntimeDriverFactory,
          prepareRuntimeExecution: this.context.prepareRuntimeExecution,
          mergeDynamicWorkflowConsensus: this.context.mergeDynamicWorkflowConsensus,
          runNegotiationSession: this.context.runNegotiationSession,
          handoffReloadRequests: this.context.handoffReloadRequests,
          ...input.routeExecutionHandoff.statusReport(),
          cancellationSignal: input.cancellationSignal,
          executeBoundedModelLoop: this.context.executeBoundedModelLoop,
        });
        return;
      case 'workspace_edit_approval':
        await this.context.prepareWorkspaceEditApproval({
          approvals: this.context.approvals,
          negotiations: this.context.negotiations,
          runs: this.context.runs,
          clientPublisher: this.context.clientPublisher,
          prepareRuntimeExecution: this.context.prepareRuntimeExecution,
          prepareCompanionAgentTurn: this.context.prepareCompanionAgentTurn,
          prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
          mergeDynamicWorkflowConsensus: this.context.mergeDynamicWorkflowConsensus,
          runNegotiationSession: this.context.runNegotiationSession,
          handoffReloadRequests: this.context.handoffReloadRequests,
          ...input.routeExecutionHandoff.workspaceEditApproval(),
        });
        return;
      case 'model_reply':
      case 'context_negotiation':
      case 'approval_resolution':
      case 'agent_configuration_proposal':
      case 'workflow_control_response':
      case 'failure_recovery_response':
        break;
    }

    await this.context.answerModel({
      negotiations: this.context.negotiations,
      runs: this.context.runs,
      clientPublisher: this.context.clientPublisher,
      agentRuntimeDriverFactory: this.context.agentRuntimeDriverFactory,
      prepareRuntimeExecution: this.context.prepareRuntimeExecution,
      prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
      prepareCompanionAgentTurn: this.context.prepareCompanionAgentTurn,
      runNegotiationSession: this.context.runNegotiationSession,
      handoffReloadRequests: this.context.handoffReloadRequests,
      ...input.routeExecutionHandoff.modelReply(),
      cancellationSignal: input.cancellationSignal,
      executeBoundedModelLoop: this.context.executeBoundedModelLoop,
      contextRequiredWorkflow: this.context.contextRequiredWorkflow,
    });
  }
}

export interface PromptRunRouteAnsweringInput {
  readonly promptRoute: PromptRouteAnswerTargetSource;
  readonly routeExecutionHandoff: PromptRunRouteExecutionHandoff;
  readonly cancellationSignal?: AbortSignal;
}
