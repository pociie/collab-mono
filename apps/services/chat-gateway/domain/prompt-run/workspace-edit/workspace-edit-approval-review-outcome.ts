import type {
  RouteExecutionAuthorityAssessment,
} from '../route/route-execution-authority-assessment.js';
import type {
  WorkspaceEditApprovalGateContext,
  WorkspaceEditApprovalGateDecision,
} from './workspace-edit-approval-gate.js';
import {
  WorkspaceEditApprovalGateOutcome,
  type WorkspaceEditApprovalGateOutcomeKind,
} from './workspace-edit-approval-gate-outcome.js';
import type {
  WorkspaceEditApprovalReviewOutcomeInput,
  WorkspaceEditApprovalReviewRequestInput,
  WorkspaceEditApprovalWaitingInput,
} from './workspace-edit-approval-review-input.js';

export type {
  WorkspaceEditApprovalReviewOutcomeInput,
  WorkspaceEditApprovalReviewRequestInput,
  WorkspaceEditApprovalWaitingInput,
} from './workspace-edit-approval-review-input.js';

export type WorkspaceEditApprovalReviewStep<
  TPlan,
  TManifest,
  TConsensus,
  TGate extends WorkspaceEditApprovalGateDecision,
  TOrchestratorRun,
  TSubAgentRun extends { readonly id: string },
  TRequestRef,
  TContextRef,
  TToolPolicy,
> =
  | {
      readonly kind: 'closed_before_approval';
      readonly context: WorkspaceEditApprovalGateContext<
        TPlan,
        RouteExecutionAuthorityAssessment,
        TConsensus,
        TGate
      >;
    }
  | {
      readonly kind: 'waiting_for_approval';
      readonly approvalRequestInput: WorkspaceEditApprovalReviewRequestInput<
        TPlan,
        TManifest,
        TConsensus,
        TGate,
        TOrchestratorRun,
        TSubAgentRun,
        TRequestRef,
        TContextRef,
        TToolPolicy
      >;
    };

export class WorkspaceEditApprovalReviewOutcome<
  TPlan = unknown,
  TManifest = unknown,
  TConsensus = unknown,
  TGate extends WorkspaceEditApprovalGateDecision = WorkspaceEditApprovalGateDecision,
  TOrchestratorRun = unknown,
  TSubAgentRun extends { readonly id: string } = { readonly id: string },
  TRequestRef = unknown,
  TContextRef = unknown,
  TToolPolicy = unknown,
> {
  private constructor(
    private readonly input: WorkspaceEditApprovalReviewOutcomeInput<
      TPlan,
      TManifest,
      TConsensus,
      TGate,
      TOrchestratorRun,
      TSubAgentRun,
      TRequestRef,
      TContextRef,
      TToolPolicy
    >,
  ) {}

  static afterNegotiation<
    TPlan,
    TManifest,
    TConsensus,
    TGate extends WorkspaceEditApprovalGateDecision,
    TOrchestratorRun,
    TSubAgentRun extends { readonly id: string },
    TRequestRef,
    TContextRef,
    TToolPolicy,
  >(
    input: WorkspaceEditApprovalReviewOutcomeInput<
      TPlan,
      TManifest,
      TConsensus,
      TGate,
      TOrchestratorRun,
      TSubAgentRun,
      TRequestRef,
      TContextRef,
      TToolPolicy
    >,
  ): WorkspaceEditApprovalReviewOutcome<
    TPlan,
    TManifest,
    TConsensus,
    TGate,
    TOrchestratorRun,
    TSubAgentRun,
    TRequestRef,
    TContextRef,
    TToolPolicy
  > {
    return new WorkspaceEditApprovalReviewOutcome(input);
  }

  kind(): WorkspaceEditApprovalGateOutcomeKind {
    return WorkspaceEditApprovalGateOutcome.from(this.input.gate).kind();
  }

  step(): WorkspaceEditApprovalReviewStep<
    TPlan,
    TManifest,
    TConsensus,
    TGate,
    TOrchestratorRun,
    TSubAgentRun,
    TRequestRef,
    TContextRef,
    TToolPolicy
  > {
    if (this.kind() === 'closed_before_approval') {
      return {
        kind: 'closed_before_approval',
        context: this.closedGateContext(),
      };
    }

    return {
      kind: 'waiting_for_approval',
      approvalRequestInput: this.approvalRequestInput(),
    };
  }

  closedGateContext(): WorkspaceEditApprovalGateContext<
    TPlan,
    RouteExecutionAuthorityAssessment,
    TConsensus,
    TGate
  > {
    return {
      policyMode: this.input.policyMode,
      plan: this.input.plan,
      routeExecutionAuthority: this.input.routeExecutionAuthority,
      consensus: this.input.consensus,
      gate: this.input.gate,
      negotiationSessionId: this.input.negotiationSessionId,
    };
  }

  closedBeforeApprovalContext(): WorkspaceEditApprovalGateContext<
    TPlan,
    RouteExecutionAuthorityAssessment,
    TConsensus,
    TGate
  > | undefined {
    return this.kind() === 'closed_before_approval'
      ? this.closedGateContext()
      : undefined;
  }

  approvalRequestInput(): WorkspaceEditApprovalReviewRequestInput<
    TPlan,
    TManifest,
    TConsensus,
    TGate,
    TOrchestratorRun,
    TSubAgentRun,
    TRequestRef,
    TContextRef,
    TToolPolicy
  > {
    return {
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun: this.input.subAgentRun,
      requestRef: this.input.requestRef,
      plan: this.input.plan,
      manifest: this.input.manifest,
      handoffPackageIds: this.input.handoffPackageIds,
      contextRefs: this.input.contextRefs,
      toolPolicy: this.input.toolPolicy,
      routeExecutionAuthority: this.input.routeExecutionAuthority,
      consensus: this.input.consensus,
      gate: this.input.gate,
    };
  }

  waitingApprovalRequestInput(): WorkspaceEditApprovalReviewRequestInput<
    TPlan,
    TManifest,
    TConsensus,
    TGate,
    TOrchestratorRun,
    TSubAgentRun,
    TRequestRef,
    TContextRef,
    TToolPolicy
  > | undefined {
    return this.kind() === 'waiting_for_approval'
      ? this.approvalRequestInput()
      : undefined;
  }

  waitingForApprovalInput<TTaskRef, TApprovalRequest>(input: {
    readonly taskRef?: TTaskRef;
    readonly workspacePath: string;
    readonly teamId?: string;
    readonly userId?: string;
    readonly agentId?: string;
    readonly approvalRequest: TApprovalRequest;
  }): WorkspaceEditApprovalWaitingInput<
    TSubAgentRun,
    TRequestRef,
    TTaskRef,
    TGate,
    TApprovalRequest
  > {
    return {
      subAgentRun: this.input.subAgentRun,
      requestRef: this.input.requestRef,
      taskRef: input.taskRef,
      workspacePath: input.workspacePath,
      teamId: input.teamId,
      userId: input.userId,
      agentId: input.agentId ?? this.input.subAgentRun.id,
      policyMode: this.input.policyMode,
      negotiationSessionId: this.input.negotiationSessionId,
      gate: this.input.gate,
      approvalRequest: input.approvalRequest,
    };
  }
}
