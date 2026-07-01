import type {
  McpDescriptorApprovalPin,
} from '../support/mcp-descriptor-approval.js';
import {
  McpDescriptorApproval,
} from '../support/mcp-descriptor-approval.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../route/route-execution-authority-assessment.js';
import type {
  WorkspaceEditApprovalRequestProjectionInput,
  WorkspaceEditApprovalRequestProjectionSnapshot,
  WorkspaceEditApprovalPlanSnapshot,
  WorkspaceEditApprovalManifestSnapshot,
} from './workspace-edit-approval-request-projection.js';
import {
  WorkspaceEditApprovalRequestProjection,
} from './workspace-edit-approval-request-projection.js';
import type {
  WorkspaceEditApprovalGateDecision,
  WorkspaceEditApprovalReadinessPatch,
} from './workspace-edit-approval-readiness-settlement.js';
import {
  WorkspaceEditApprovalReadinessSettlement,
} from './workspace-edit-approval-readiness-settlement.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface WorkspaceEditApprovalRequestCommand
{
  readonly id: WorkspaceEditApprovalRequestProjectionSnapshot['id'];
  readonly orchestratorRunId: WorkspaceEditApprovalRequestProjectionSnapshot['orchestratorRunId'];
  readonly subAgentRunId: WorkspaceEditApprovalRequestProjectionSnapshot['subAgentRunId'];
  readonly requestRefId: WorkspaceEditApprovalRequestProjectionSnapshot['requestRefId'];
  readonly title: WorkspaceEditApprovalRequestProjectionSnapshot['title'];
  readonly summary: WorkspaceEditApprovalRequestProjectionSnapshot['summary'];
  readonly reason: WorkspaceEditApprovalRequestProjectionSnapshot['reason'];
  readonly action: WorkspaceEditApprovalRequestProjectionSnapshot['action'];
  readonly status: WorkspaceEditApprovalRequestProjectionSnapshot['status'];
  readonly requestedAt: WorkspaceEditApprovalRequestProjectionSnapshot['requestedAt'];
  readonly files: Array<WorkspaceEditApprovalRequestProjectionSnapshot['files'][number]>;
  readonly detail: WorkspaceEditApprovalRequestProjectionSnapshot['detail'];
}

export interface WorkspaceEditApprovalWaitingSettlementInput<
  TPlan extends WorkspaceEditApprovalPlanSnapshot = WorkspaceEditApprovalPlanSnapshot,
  TManifest extends WorkspaceEditApprovalManifestSnapshot = WorkspaceEditApprovalManifestSnapshot,
  TGate = WorkspaceEditApprovalGateDecision,
> {
  readonly runId: string;
  readonly agentId: string;
  readonly policyMode?: string;
  readonly negotiationSessionId: string;
  readonly gate: TGate;
  readonly approvalRequest: {
    readonly approvalId: WorkspaceEditApprovalRequestProjectionInput['approvalId'];
    readonly requestedAt: WorkspaceEditApprovalRequestProjectionInput['requestedAt'];
    readonly orchestratorRun: WorkspaceEditApprovalRequestProjectionInput['orchestratorRun'];
    readonly subAgentRun: WorkspaceEditApprovalRequestProjectionInput['subAgentRun'];
    readonly requestRef: WorkspaceEditApprovalRequestProjectionInput['requestRef'];
    readonly plan: TPlan;
    readonly manifest: TManifest;
    readonly handoffPackageIds: WorkspaceEditApprovalRequestProjectionInput['handoffPackageIds'];
    readonly contextRefCount: WorkspaceEditApprovalRequestProjectionInput['contextRefCount'];
    readonly toolPolicy: WorkspaceEditApprovalRequestProjectionInput['toolPolicy'];
    readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
    readonly consensus?: WorkspaceEditApprovalRequestProjectionInput['consensus'];
    readonly gateSummary: WorkspaceEditApprovalRequestProjectionInput['gateSummary'];
  };
}

export interface WorkspaceEditApprovalPendingCommand<
  TPlan,
  TRequestRef,
  TTaskRef,
> {
  readonly approval: WorkspaceEditApprovalRequestCommand;
  readonly socketId: string;
  readonly workspacePath: string;
  readonly teamId?: string;
  readonly userId?: string;
  readonly mcpDescriptorApprovalPins: readonly McpDescriptorApprovalPin[];
  readonly plan: TPlan;
  readonly requestRef: TRequestRef;
  readonly taskRef?: TTaskRef;
}

export interface WorkspaceEditApprovalClientTraceCommand<TRequestRef, TTaskRef> {
  readonly event: {
    readonly type: 'step';
    readonly label: string;
    readonly content: string;
  };
  readonly requestRef: TRequestRef;
  readonly taskRef?: TTaskRef;
}

export type WorkspaceEditApprovalWaitingPatch<
  TPlan,
  TGate,
> = WorkspaceEditApprovalReadinessPatch<
  TPlan,
  RouteExecutionAuthorityAssessment,
  WorkspaceEditApprovalRequestProjectionInput['consensus'],
  TGate
>;

export interface WorkspaceEditApprovalWaitingImpact<
  TPlan,
  TRequestRef,
  TTaskRef,
  TPatch,
> {
  readonly subAgentPatch: TPatch;
  readonly pendingApproval: WorkspaceEditApprovalPendingCommand<TPlan, TRequestRef, TTaskRef>;
  readonly clientTrace: WorkspaceEditApprovalClientTraceCommand<TRequestRef, TTaskRef>;
  readonly waitingTrace: PromptRunTraceIntent;
}

export class WorkspaceEditApprovalWaitingSettlement<
  TPlan extends WorkspaceEditApprovalPlanSnapshot = WorkspaceEditApprovalPlanSnapshot,
  TManifest extends WorkspaceEditApprovalManifestSnapshot = WorkspaceEditApprovalManifestSnapshot,
  TGate = WorkspaceEditApprovalGateDecision,
> {
  private constructor(
    private readonly input: WorkspaceEditApprovalWaitingSettlementInput<
      TPlan,
      TManifest,
      TGate
    >,
  ) {}

  static waitingForApproval<
    TPlan extends WorkspaceEditApprovalPlanSnapshot,
    TManifest extends WorkspaceEditApprovalManifestSnapshot,
    TGate,
  >(
    input: WorkspaceEditApprovalWaitingSettlementInput<TPlan, TManifest, TGate>,
  ): WorkspaceEditApprovalWaitingSettlement<TPlan, TManifest, TGate> {
    return new WorkspaceEditApprovalWaitingSettlement(input);
  }

  approvalRequest(): WorkspaceEditApprovalRequestCommand {
    const projection = WorkspaceEditApprovalRequestProjection.from(this.input.approvalRequest);
    return {
      ...projection,
      files: projection.files.map(file => ({ ...file })),
    };
  }

  subAgentPatch(): WorkspaceEditApprovalReadinessPatch<
    TPlan,
    RouteExecutionAuthorityAssessment,
    WorkspaceEditApprovalRequestProjectionInput['consensus'],
    TGate
  > {
    return this.readinessSettlement().subAgentPatch();
  }

  pendingApprovalCommand<TRequestRef, TTaskRef>(input: {
    readonly socketId: string;
    readonly workspacePath: string;
    readonly teamId?: string;
    readonly userId?: string;
    readonly requestRef: TRequestRef;
    readonly taskRef?: TTaskRef;
  }): WorkspaceEditApprovalPendingCommand<TPlan, TRequestRef, TTaskRef> {
    const approval = this.approvalRequest();
    return {
      approval,
      socketId: input.socketId,
      workspacePath: input.workspacePath,
      teamId: input.teamId,
      userId: input.userId,
      mcpDescriptorApprovalPins: this.mcpDescriptorApprovalPins(approval),
      plan: this.input.approvalRequest.plan,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    };
  }

  clientTraceCommand<TRequestRef, TTaskRef>(input: {
    readonly requestRef: TRequestRef;
    readonly taskRef?: TTaskRef;
  }): WorkspaceEditApprovalClientTraceCommand<TRequestRef, TTaskRef> {
    return {
      event: {
        type: 'step',
        label: '권한 확인 대기',
        content: `${this.input.approvalRequest.plan.files.length}개 파일 작성 승인 필요`,
      },
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    };
  }

  waitingTrace(): PromptRunTraceIntent {
    return this.readinessSettlement().waitingTrace();
  }

  waitingImpact<TRequestRef, TTaskRef>(input: {
    readonly socketId: string;
    readonly workspacePath: string;
    readonly teamId?: string;
    readonly userId?: string;
    readonly requestRef: TRequestRef;
    readonly taskRef?: TTaskRef;
  }): WorkspaceEditApprovalWaitingImpact<
    TPlan,
    TRequestRef,
    TTaskRef,
    WorkspaceEditApprovalWaitingPatch<TPlan, TGate>
  > {
    return {
      subAgentPatch: this.subAgentPatch(),
      pendingApproval: this.pendingApprovalCommand(input),
      clientTrace: this.clientTraceCommand({
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      }),
      waitingTrace: this.waitingTrace(),
    };
  }

  private readinessSettlement(): WorkspaceEditApprovalReadinessSettlement<
    TPlan,
    RouteExecutionAuthorityAssessment,
    WorkspaceEditApprovalRequestProjectionInput['consensus'],
    TGate
  > {
    return WorkspaceEditApprovalReadinessSettlement.waitingForApproval({
      runId: this.input.runId,
      approvalFiles: this.approvalRequest().files,
      context: {
        policyMode: this.input.policyMode,
        plan: this.input.approvalRequest.plan,
        routeExecutionAuthority: this.input.approvalRequest.routeExecutionAuthority,
        approvalId: this.input.approvalRequest.approvalId,
        negotiationSessionId: this.input.negotiationSessionId,
        consensus: this.input.approvalRequest.consensus,
        gate: this.input.gate,
      },
    });
  }

  private mcpDescriptorApprovalPins(
    approval: WorkspaceEditApprovalRequestCommand,
  ): readonly McpDescriptorApprovalPin[] {
    return McpDescriptorApproval.pinsFromManifest({
      manifest: this.input.approvalRequest.manifest,
      agentId: this.input.agentId,
      approvalId: approval.id,
      approvedAt: approval.requestedAt,
    });
  }
}
