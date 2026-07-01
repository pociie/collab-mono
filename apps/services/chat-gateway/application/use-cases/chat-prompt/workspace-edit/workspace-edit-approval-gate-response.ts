import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalGateSettlement,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditApprovalGateContext,
  WorkspaceEditApprovalGateDecision,
} from '../../../../domain/prompt-run/index.js';
import {
  createWorkspaceEditApprovalGateResponseContext,
  type WorkspaceEditApprovalGateResponseContext,
  type WorkspaceEditApprovalGateResponseContextInput,
} from './workspace-edit-approval-gate-response-collaborators.js';

export type {
  WorkspaceEditApprovalGateResponseContext,
  WorkspaceEditApprovalGateResponseContextInput,
} from './workspace-edit-approval-gate-response-collaborators.js';

export class WorkspaceEditApprovalGateResponse {
  private constructor(private readonly context: WorkspaceEditApprovalGateResponseContext) {}

  static from(
    input: WorkspaceEditApprovalGateResponseContextInput,
  ): WorkspaceEditApprovalGateResponse {
    return new WorkspaceEditApprovalGateResponse(
      createWorkspaceEditApprovalGateResponseContext(input),
    );
  }

  publishClosed<
    TPlan,
    TRouteExecutionAuthority,
    TConsensus,
    TGate extends WorkspaceEditApprovalGateDecision,
  >(input: {
    readonly subAgentRun: SubAgentRun;
    readonly orchestratorRun: OrchestratorRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly context: WorkspaceEditApprovalGateContext<
      TPlan,
      TRouteExecutionAuthority,
      TConsensus,
      TGate
    >;
  }): SubAgentRun {
    const gateSettlement = WorkspaceEditApprovalGateSettlement.closed({
      completedAt: this.context.now(),
      context: input.context,
    });
    const closedImpact = gateSettlement.closedImpact();
    const subAgentRun = this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      closedImpact.subAgentPatch,
    );
    this.context.runs.updateOrchestratorRun(
      this.context.client,
      input.orchestratorRun,
      closedImpact.orchestratorPatch,
    );
    const replyDelivery = closedImpact.replyDelivery;
    for (const delta of replyDelivery.chunks) {
      this.context.clientPublisher.replyDelta(this.context.client, {
        delta,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    this.context.clientPublisher.replyCompleted(this.context.client, {
      ...replyDelivery.completion,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
    return subAgentRun;
  }
}
