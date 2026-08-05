import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { RuntimeManifestSnapshot } from '../../../../domain/prompt-run/index.js';
import type { WorkspaceEditPlan } from '../../../../domain/prompt-run/index.js';
import type {
  ChatRuntimeAgentClaim,
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { RouteExecutionAuthorityAssessment } from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalManifest,
  WorkspaceEditApprovalNegotiation,
  WorkspaceEditApprovalReviewOutcome,
} from '../../../../domain/prompt-run/index.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { PromptRouteControl } from '../prompt-route/index.js';
import {
  createWorkspaceEditApprovalReviewContext,
  type WorkspaceEditApprovalReviewContext,
  type WorkspaceEditApprovalReviewContextInput,
} from './workspace-edit-approval-review-context.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

export type {
  WorkspaceEditApprovalReviewContext,
  WorkspaceEditApprovalReviewContextInput,
} from './workspace-edit-approval-review-context.js';

export interface WorkspaceEditApprovalReviewInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly workspacePath: string;
  readonly teamId?: string;
  readonly userId?: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
  readonly primaryFlowId: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly plan: WorkspaceEditPlan;
  readonly prepared: ManifestPreparationResult;
  readonly routeControl: PromptRouteControl;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class WorkspaceEditApprovalReview {
  private constructor(private readonly context: WorkspaceEditApprovalReviewContext) {}

  static from(input: WorkspaceEditApprovalReviewContextInput): WorkspaceEditApprovalReview {
    return new WorkspaceEditApprovalReview(createWorkspaceEditApprovalReviewContext(input));
  }

  async conduct(input: WorkspaceEditApprovalReviewInput): Promise<void> {
    if (this.context.runs.isCancelled(input.orchestratorRun, input.subAgentRun)) return;
    const reviewedRun = this.context.collaborators.planningReviewResponse().publish({
      subAgentRun: input.subAgentRun,
      policyMode: input.toolPolicy.workspaceEdit,
      plan: input.plan,
      routeExecutionAuthority: input.routeExecutionAuthority,
    });
    const { companionRuns, handoffPackageIds } = await this.context.collaborators
      .dynamicWorkflowReview()
      .conduct({
        orchestratorRun: input.orchestratorRun,
        primaryRun: reviewedRun,
        requestRefId: input.requestRef.id,
        dynamicWorkflow: input.prepared.dynamicWorkflow,
        contextRefs: input.contextRefs,
        providerId: input.providerId,
        model: input.model,
        flowId: input.primaryFlowId,
        workspacePath: input.workspacePath,
        toolPolicy: input.toolPolicy,
        runtimeSandbox: input.runtimeSandbox,
        reasoningEffort: input.reasoningEffort,
        runtimeRouteSession: input.runtimeRouteSession,
      });
    const { consensusTrace, consensusReport, workspaceEditGate } = this.context.collaborators
      .consensusGateResponse()
      .publish({
        orchestratorRun: input.orchestratorRun,
        subAgentRun: reviewedRun,
        plan: input.plan,
      });
    const approvalNegotiation = WorkspaceEditApprovalNegotiation.fromApprovalReview({
      gate: workspaceEditGate,
      consensus: consensusReport,
      routeExecutionAuthority: input.routeExecutionAuthority,
      requiredRuntimeApprovals: WorkspaceEditApprovalManifest.from(
        input.prepared.manifest as RuntimeManifestSnapshot,
      ).requiredRuntimeApprovals(),
    });
    const negotiationSession = this.context.collaborators.approvalNegotiationOpening().open({
      requestRef: input.requestRef,
      orchestratorRun: input.orchestratorRun,
      primaryRun: reviewedRun,
      companionRuns,
      routeControl: input.routeControl,
      gate: workspaceEditGate,
      consensus: consensusReport,
      consensusTraceId: consensusTrace?.id,
      negotiation: approvalNegotiation,
    });
    const approvalReviewOutcome = WorkspaceEditApprovalReviewOutcome.afterNegotiation({
      orchestratorRun: input.orchestratorRun,
      subAgentRun: reviewedRun,
      requestRef: input.requestRef,
      plan: input.plan,
      manifest: input.prepared.manifest as RuntimeManifestSnapshot,
      handoffPackageIds,
      contextRefs: input.contextRefs,
      toolPolicy: input.toolPolicy,
      policyMode: input.toolPolicy.workspaceEdit,
      routeExecutionAuthority: input.routeExecutionAuthority,
      consensus: consensusReport,
      gate: workspaceEditGate,
      negotiationSessionId: negotiationSession.id,
    });
    const closedBeforeApprovalContext = approvalReviewOutcome.closedBeforeApprovalContext();

    if (closedBeforeApprovalContext) {
      this.context.collaborators.approvalGateResponse().publishClosed({
        subAgentRun: reviewedRun,
        orchestratorRun: input.orchestratorRun,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
        context: closedBeforeApprovalContext,
      });
      return;
    }

    const approvalRequest = this.context.collaborators.approvalRequest(
      approvalReviewOutcome.waitingApprovalRequestInput() ??
        approvalReviewOutcome.approvalRequestInput(),
    );

    this.context.collaborators.approvalWaitingResponse().publish(
      approvalReviewOutcome.waitingForApprovalInput({
        taskRef: input.taskRef,
        workspacePath: input.workspacePath,
        teamId: input.teamId,
        userId: input.userId,
        agentId: input.prepared.assemblyPlan.agentClaim?.agentId,
        approvalRequest,
      }),
    );
  }
}
