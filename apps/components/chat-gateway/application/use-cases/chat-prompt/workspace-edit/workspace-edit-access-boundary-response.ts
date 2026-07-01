import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditAccessBoundarySettlement,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditAccessPolicy,
} from '../../../../domain/prompt-run/index.js';
import {
  createWorkspaceEditAccessBoundaryResponseContext,
  type WorkspaceEditAccessBoundaryResponseContext,
  type WorkspaceEditAccessBoundaryResponseContextInput,
} from './workspace-edit-access-boundary-response-collaborators.js';

export type {
  WorkspaceEditAccessBoundaryResponseContext,
  WorkspaceEditAccessBoundaryResponseContextInput,
} from './workspace-edit-access-boundary-response-collaborators.js';

export class WorkspaceEditAccessBoundaryResponse {
  private constructor(private readonly context: WorkspaceEditAccessBoundaryResponseContext) {}

  static from(
    input: WorkspaceEditAccessBoundaryResponseContextInput,
  ): WorkspaceEditAccessBoundaryResponse {
    return new WorkspaceEditAccessBoundaryResponse(
      createWorkspaceEditAccessBoundaryResponseContext(input),
    );
  }

  publishBlockedByExecutionAuthority<TPolicy extends WorkspaceEditAccessPolicy>(
    input: WorkspaceEditAccessBoundaryBlockedResponseInput<TPolicy>,
  ): SubAgentRun {
    const accessSettlement = WorkspaceEditAccessBoundarySettlement.blockedByExecutionAuthority({
      runId: input.subAgentRun.id,
      completedAt: this.context.now(),
      routeExecutionAuthority: input.routeExecutionAuthority,
    });
    const impact = accessSettlement.accessBoundaryImpact();
    this.context.runs.emitRunTrace(this.context.client, impact.runTrace);
    const subAgentRun = this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      impact.subAgentPatch,
    );
    this.context.runs.updateOrchestratorRun(
      this.context.client,
      input.orchestratorRun,
      impact.orchestratorPatch,
    );
    for (const delta of impact.replyDelivery.chunks) {
      this.context.clientPublisher.replyDelta(this.context.client, {
        delta,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    this.context.clientPublisher.replyCompleted(this.context.client, {
      ...impact.replyDelivery.completion,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
    return subAgentRun;
  }
}

export interface WorkspaceEditAccessBoundaryBlockedResponseInput<TPolicy extends WorkspaceEditAccessPolicy> {
    readonly subAgentRun: SubAgentRun;
    readonly orchestratorRun: OrchestratorRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly routeExecutionAuthority: TPolicy;
}
