import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalWaitingSettlement,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import type {
  RouteExecutionAuthorityAssessment,
  WorkspaceEditApprovalGateDecision,
  WorkspaceEditApprovalManifestSnapshot,
  WorkspaceEditApprovalRequestProjectionInput,
  WorkspaceEditApprovalWaitingSettlementInput,
} from '../../../../domain/prompt-run/index.js';
import type {
  ApprovalRequests,
} from '../prompt-run/collaboration/prompt-run-approval-collaborations.js';
import {
  createWorkspaceEditApprovalWaitingResponseContext,
  type WorkspaceEditApprovalWaitingResponseContext,
  type WorkspaceEditApprovalWaitingResponseContextInput,
} from './workspace-edit-approval-waiting-response-collaborators.js';

export type {
  WorkspaceEditApprovalWaitingResponseContext,
  WorkspaceEditApprovalWaitingResponseContextInput,
} from './workspace-edit-approval-waiting-response-collaborators.js';

export interface WorkspaceEditApprovalWaitingRequest<TGate extends WorkspaceEditApprovalGateDecision> {
  readonly orchestratorRun: WorkspaceEditApprovalRequestProjectionInput['orchestratorRun'];
  readonly subAgentRun: WorkspaceEditApprovalRequestProjectionInput['subAgentRun'];
  readonly requestRef: WorkspaceEditApprovalRequestProjectionInput['requestRef'];
  readonly plan: WorkspaceEditPlan;
  readonly manifest: RuntimeManifestSnapshot & WorkspaceEditApprovalManifestSnapshot;
  readonly handoffPackageIds: WorkspaceEditApprovalRequestProjectionInput['handoffPackageIds'];
  readonly contextRefCount: WorkspaceEditApprovalRequestProjectionInput['contextRefCount'];
  readonly toolPolicy: WorkspaceEditApprovalRequestProjectionInput['toolPolicy'];
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly consensus?: WorkspaceEditApprovalRequestProjectionInput['consensus'];
  readonly gateSummary: WorkspaceEditApprovalRequestProjectionInput['gateSummary'];
  readonly gate?: TGate;
}

export class WorkspaceEditApprovalWaitingResponse {
  private constructor(private readonly context: WorkspaceEditApprovalWaitingResponseContext) {}

  static from(
    input: WorkspaceEditApprovalWaitingResponseContextInput,
  ): WorkspaceEditApprovalWaitingResponse {
    return new WorkspaceEditApprovalWaitingResponse(
      createWorkspaceEditApprovalWaitingResponseContext(input),
    );
  }

  publish<TGate extends WorkspaceEditApprovalGateDecision>(input: {
    readonly subAgentRun: SubAgentRun;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly workspacePath: string;
    readonly teamId?: string;
    readonly userId?: string;
    readonly agentId: string;
    readonly policyMode?: string;
    readonly negotiationSessionId: string;
    readonly gate: TGate;
    readonly approvalRequest: WorkspaceEditApprovalWaitingRequest<TGate> & {
      readonly orchestratorRun: OrchestratorRun;
      readonly subAgentRun: SubAgentRun;
    };
  }): SubAgentRun {
    const approvalWaiting = WorkspaceEditApprovalWaitingSettlement.waitingForApproval({
      runId: input.subAgentRun.id,
      agentId: input.agentId,
      policyMode: input.policyMode,
      negotiationSessionId: input.negotiationSessionId,
      gate: input.gate,
      approvalRequest: {
        ...input.approvalRequest,
        approvalId: this.context.approvalId(),
        requestedAt: this.context.now(),
      },
    });
    const waitingImpact = approvalWaiting.waitingImpact({
      socketId: this.context.client.id,
      workspacePath: input.workspacePath,
      teamId: input.teamId,
      userId: input.userId,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
    const subAgentRun = this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      waitingImpact.subAgentPatch,
    );
    const pendingApproval = waitingImpact.pendingApproval;
    this.context.approvals.requestWorkspaceApproval(pendingApproval);
    this.context.clientPublisher.approvalRequested(
      this.context.client,
      pendingApproval.approval,
    );
    this.context.clientPublisher.traceEvent(
      this.context.client,
      waitingImpact.clientTrace,
    );
    this.context.runs.emitRunTrace(this.context.client, waitingImpact.waitingTrace);
    return subAgentRun;
  }
}
