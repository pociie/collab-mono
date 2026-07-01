import type {
  RouteExecutionAuthorityAssessment,
} from '../route/route-execution-authority-assessment.js';
import type {
  WorkspaceEditApprovalGateDecision,
} from './workspace-edit-approval-gate.js';

export interface WorkspaceEditApprovalReviewOutcomeInput<
  TPlan,
  TManifest,
  TConsensus,
  TGate extends WorkspaceEditApprovalGateDecision,
  TOrchestratorRun,
  TSubAgentRun extends { readonly id: string },
  TRequestRef,
  TContextRef,
  TToolPolicy,
> {
  readonly orchestratorRun: TOrchestratorRun;
  readonly subAgentRun: TSubAgentRun;
  readonly requestRef: TRequestRef;
  readonly plan: TPlan;
  readonly manifest: TManifest;
  readonly handoffPackageIds: readonly string[];
  readonly contextRefs: readonly TContextRef[];
  readonly toolPolicy: TToolPolicy;
  readonly policyMode?: string;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly consensus: TConsensus;
  readonly gate: TGate;
  readonly negotiationSessionId: string;
}

export interface WorkspaceEditApprovalReviewRequestInput<
  TPlan,
  TManifest,
  TConsensus,
  TGate extends WorkspaceEditApprovalGateDecision,
  TOrchestratorRun,
  TSubAgentRun,
  TRequestRef,
  TContextRef,
  TToolPolicy,
> {
  readonly orchestratorRun: TOrchestratorRun;
  readonly subAgentRun: TSubAgentRun & { readonly id: string };
  readonly requestRef: TRequestRef;
  readonly plan: TPlan;
  readonly manifest: TManifest;
  readonly handoffPackageIds: readonly string[];
  readonly contextRefs: readonly TContextRef[];
  readonly toolPolicy: TToolPolicy;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly consensus: TConsensus;
  readonly gate: TGate;
}

export interface WorkspaceEditApprovalWaitingInput<
  TSubAgentRun,
  TRequestRef,
  TTaskRef,
  TGate extends WorkspaceEditApprovalGateDecision,
  TApprovalRequest,
> {
  readonly subAgentRun: TSubAgentRun;
  readonly requestRef: TRequestRef;
  readonly taskRef?: TTaskRef;
  readonly workspacePath: string;
  readonly teamId?: string;
  readonly userId?: string;
  readonly agentId: string;
  readonly policyMode?: string;
  readonly negotiationSessionId: string;
  readonly gate: TGate;
  readonly approvalRequest: TApprovalRequest;
}
