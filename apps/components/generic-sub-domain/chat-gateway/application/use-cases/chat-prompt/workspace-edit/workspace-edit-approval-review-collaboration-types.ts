import type { ChatPromptClientConnectionPort } from '../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { CoordinationNegotiationSessionRecord } from '../../../../domain/coordination/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { RuntimeManifestSnapshot } from '../../../../domain/prompt-run/index.js';
import type { WorkspaceEditPlan } from '../../../../domain/prompt-run/index.js';
import type { ConsensusReport, WorkflowAIToolPolicy } from '../../../../domain/prompt-run/index.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../ports/outbound/runtime/index.js';
import type {
  DynamicWorkflowConsensusMergeDecision,
  GenerateAgentReply,
  MergeDynamicWorkflowConsensus,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
  RunNegotiationSession,
  MaterializedDynamicWorkflowPlan,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { WorkspaceEditApprovalPublisher } from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  RouteExecutionAuthorityAssessment,
  WorkspaceEditApprovalGateContext,
  WorkspaceEditApprovalNegotiation,
} from '../../../../domain/prompt-run/index.js';
import type { ApprovalRequests } from '../prompt-run/collaboration/prompt-run-approval-collaborations.js';
import type { NegotiationSessions } from '../prompt-run/collaboration/prompt-run-negotiation-collaborations.js';
import type { WorkspaceEditApprovalReviewCollaboration } from '../../../ports/outbound/run/workspace-edit-run-collaboration.js';
import type { WorkspaceEditConsensusGateResponseResult } from './workspace-edit-consensus-gate-response.js';
import type { WorkspaceEditDynamicWorkflowReviewResult } from './workspace-edit-dynamic-workflow-review.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { WorkspaceEditApprovalWaitingRequest } from './workspace-edit-approval-waiting-response.js';
import type { PromptRouteControl } from '../prompt-route/index.js';

export interface WorkspaceEditApprovalGateDecision extends DynamicWorkflowConsensusMergeDecision {}

export interface WorkspaceEditApprovalRequest extends WorkspaceEditApprovalWaitingRequest<WorkspaceEditApprovalGateDecision> {
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
}

export interface WorkspaceEditApprovalRequestFactoryInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly requestRef: PromptRunRequestRef;
  readonly plan: WorkspaceEditPlan;
  readonly manifest: RuntimeManifestSnapshot;
  readonly handoffPackageIds: readonly string[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly consensus: ConsensusReport | undefined;
  readonly gate: WorkspaceEditApprovalGateDecision;
}

export interface WorkspaceEditPlanningReviewPublisher {
  publish(input: {
    readonly subAgentRun: SubAgentRun;
    readonly policyMode?: string;
    readonly plan: WorkspaceEditPlan;
    readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  }): SubAgentRun;
}

export interface WorkspaceEditDynamicWorkflowReviewer {
  conduct(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly primaryRun: SubAgentRun;
    readonly requestRefId: string;
    readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
    readonly contextRefs: readonly PromptRunContextRef[];
    readonly providerId?: string;
    readonly model?: string;
    readonly flowId: string;
    readonly workspacePath?: string;
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
    readonly reasoningEffort?: 'low' | 'medium' | 'high';
    readonly runtimeRouteSession: RuntimeRouteSession;
  }): Promise<WorkspaceEditDynamicWorkflowReviewResult>;
}

export interface WorkspaceEditConsensusGatePublisher {
  publish(input: {
    readonly orchestratorRun: OrchestratorRun;
    readonly subAgentRun: SubAgentRun;
    readonly plan: WorkspaceEditPlan;
  }): WorkspaceEditConsensusGateResponseResult;
}

export interface WorkspaceEditApprovalNegotiationStarter {
  open(input: {
    readonly requestRef: PromptRunRequestRef;
    readonly orchestratorRun: OrchestratorRun;
    readonly primaryRun: SubAgentRun;
    readonly companionRuns: readonly SubAgentRun[];
    readonly routeControl: PromptRouteControl;
    readonly gate: DynamicWorkflowConsensusMergeDecision;
    readonly consensus?: ConsensusReport;
    readonly consensusTraceId?: string;
    readonly negotiation?: WorkspaceEditApprovalNegotiation;
    readonly requiresWorkspaceApproval?: boolean;
    readonly requiredRuntimeApprovals?: readonly string[];
  }): CoordinationNegotiationSessionRecord;
}

export interface WorkspaceEditApprovalGatePublisher {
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
  }): SubAgentRun;
}

export interface WorkspaceEditApprovalWaitingPublisher {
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
    readonly approvalRequest: WorkspaceEditApprovalRequest;
  }): SubAgentRun;
}

export interface WorkspaceEditApprovalReviewCollaborators {
  readonly planningReviewResponse?: WorkspaceEditPlanningReviewPublisher;
  readonly dynamicWorkflowReview?: WorkspaceEditDynamicWorkflowReviewer;
  readonly consensusGateResponse?: WorkspaceEditConsensusGatePublisher;
  readonly approvalNegotiationOpening?: WorkspaceEditApprovalNegotiationStarter;
  readonly approvalGateResponse?: WorkspaceEditApprovalGatePublisher;
  readonly approvalWaitingResponse?: WorkspaceEditApprovalWaitingPublisher;
  readonly approvalRequestFactory?: (
    input: WorkspaceEditApprovalRequestFactoryInput,
  ) => WorkspaceEditApprovalRequest;
}

export interface WorkspaceEditApprovalReviewCollaboratorContext {
  readonly client: ChatPromptClientConnectionPort;
  readonly approvals: ApprovalRequests;
  readonly negotiations: NegotiationSessions;
  readonly runs: WorkspaceEditApprovalReviewCollaboration;
  readonly clientPublisher: WorkspaceEditApprovalPublisher;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
  readonly runNegotiationSession: RunNegotiationSession;
}
