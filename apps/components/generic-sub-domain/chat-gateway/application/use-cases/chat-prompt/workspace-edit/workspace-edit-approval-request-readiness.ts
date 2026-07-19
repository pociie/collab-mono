import type {
  PromptRunRequestRef,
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
  ConsensusReport,
  WorkflowAIToolPolicy,
  WorkspaceEditApprovalGateDecision,
} from '../../../../domain/prompt-run/index.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunContextReferences,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditApprovalWaitingRequest,
} from './workspace-edit-approval-waiting-response.js';

export class WorkspaceEditApprovalRequestReadiness<TGate extends WorkspaceEditApprovalGateDecision> {
  private constructor(private readonly input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
    readonly requestRef: PromptRunRequestRef;
    readonly plan: WorkspaceEditPlan;
    readonly manifest: RuntimeManifestSnapshot;
    readonly handoffPackageIds: readonly string[];
    readonly contextRefs: readonly PromptRunContextRef[];
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
    readonly consensus?: ConsensusReport;
    readonly gate: TGate;
  }) {}

  static from<TGate extends WorkspaceEditApprovalGateDecision>(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
    readonly requestRef: PromptRunRequestRef;
    readonly plan: WorkspaceEditPlan;
    readonly manifest: RuntimeManifestSnapshot;
    readonly handoffPackageIds: readonly string[];
    readonly contextRefs: readonly PromptRunContextRef[];
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
    readonly consensus?: ConsensusReport;
    readonly gate: TGate;
  }): WorkspaceEditApprovalRequestReadiness<TGate> {
    return new WorkspaceEditApprovalRequestReadiness(input);
  }

  approvalRequest(): WorkspaceEditApprovalWaitingRequest<TGate> & {
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
  } {
    return {
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun: this.input.subAgentRun,
      requestRef: this.input.requestRef,
      plan: this.input.plan,
      manifest: this.input.manifest,
      handoffPackageIds: this.input.handoffPackageIds,
      contextRefCount: PromptRunContextReferences.from(this.input.contextRefs).count(),
      toolPolicy: this.input.toolPolicy,
      routeExecutionAuthority: this.input.routeExecutionAuthority,
      consensus: this.input.consensus,
      gateSummary: this.input.gate.summary,
    };
  }
}
