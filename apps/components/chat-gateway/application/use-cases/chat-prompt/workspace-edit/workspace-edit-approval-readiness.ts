import type {
  TeamModelSettings,
} from '../../../../domain/prompt-run/index.js';
import type {
  CollabAgentEntry,
} from '../../../../domain/prompt-run/index.js';
import type {
  LocalWorkflowDeclaration,
} from '../../../../domain/prompt-run/index.js';
import type {
  } from '../../../../domain/prompt-run/index.js';
import type {
  ChatPromptClientConnectionPort,
  } from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  } from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  } from '../../../../domain/prompt-run/index.js';
import type {
  EvaluateContextSufficiency,
  } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
  } from '../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';

import type {
  GenerateAgentReply,
  GenerateStructuredOutput,
  MergeDynamicWorkflowConsensus,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
  PrepareRuntimeExecution,
  RunNegotiationSession,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRouteControl,
  PromptRouteExecutionAuthority,
} from '../prompt-route/index.js';
import type {
  PromptRunLookup,
} from '../../../ports/outbound/run/prompt-run-lookup.js';
import type {
  SubmitPromptRequest,
} from '../../../ports/inbound/prompt-submission-use-case-ports.js';
import type {
  HandoffReloadRequestStore,
} from '../../../ports/outbound/session/handoff-reload-request-store.js';
import {
  WorkspaceEditPlanningPreparationReadiness,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalContext,
  type WorkspaceEditApprovalContextInput,
} from './workspace-edit-approval-context.js';
import {
  createWorkspaceEditApprovalReadinessContext,
  type WorkspaceEditApprovalReadinessContext,
  type WorkspaceEditApprovalReadinessContextInput,
  type WorkspaceEditApprovalReadinessDependencies,
} from './workspace-edit-approval-readiness-collaborators.js';

export type {
  WorkspaceEditAccessBoundaryResolver,
  WorkspaceEditApprovalReadinessContext,
  WorkspaceEditApprovalReadinessContextInput,
  WorkspaceEditApprovalReadinessDependencies,
  WorkspaceEditApprovalReviewer,
  WorkspaceEditPlanningPreparer,
} from './workspace-edit-approval-readiness-collaborators.js';

export interface PrepareWorkspaceEditApprovalReadinessInput extends WorkspaceEditApprovalReadinessDependencies {
  readonly client: ChatPromptClientConnectionPort;
  readonly request: SubmitPromptRequest;
  readonly requestRef: PromptRunRequestRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly teamSettings: TeamModelSettings;
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly generateAgentReply: GenerateAgentReply;
  readonly generateStructuredOutput: GenerateStructuredOutput;
  readonly effectiveAttachments?: readonly { readonly path: string; readonly name: string; readonly content?: string }[];
  readonly promptRunLookup: PromptRunLookup;
  readonly routeControl: PromptRouteControl;
  readonly routeExecutionAuthority: PromptRouteExecutionAuthority;
}

export class WorkspaceEditApprovalReadiness {
  private constructor(private readonly context: WorkspaceEditApprovalReadinessContext) {}

  static from(input: WorkspaceEditApprovalReadinessContextInput): WorkspaceEditApprovalReadiness {
    return new WorkspaceEditApprovalReadiness(
      createWorkspaceEditApprovalReadinessContext(input),
    );
  }

  async prepare(input: WorkspaceEditApprovalContextInput): Promise<void> {
    const approval = WorkspaceEditApprovalContext.from(input);
    const approvalPath = approval.approvalPath();
    const workspaceEditRoot = approvalPath.workspaceEditRoot();
    if (!workspaceEditRoot) return;

    const routeExecutionAuthority = approval.routeExecutionAuthorityFor(workspaceEditRoot);

    if (approvalPath.requiresAccessBoundary()) {
      this.context.accessBoundaryResolution.resolve(approval.accessBoundaryResolutionInput(routeExecutionAuthority));
      return;
    }

    const planningPreparation = await this.context.planningPreparation.prepare(
      approval.planningPreparationInput(workspaceEditRoot, routeExecutionAuthority),
    );
    const planningReadiness = WorkspaceEditPlanningPreparationReadiness.from(planningPreparation);
    const reviewPreparation = planningReadiness.reviewPreparation();
    if (!reviewPreparation) return;

    await this.context.approvalReview.conduct(approval.approvalReviewInput(
      reviewPreparation,
      workspaceEditRoot,
      routeExecutionAuthority,
    ));
  }
}

export async function prepareWorkspaceEditApprovalReadiness(
  input: PrepareWorkspaceEditApprovalReadinessInput,
): Promise<void> {
  const readiness = WorkspaceEditApprovalReadiness.from({
    client: input.client,
    approvals: input.approvals,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
    prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
    mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
    runNegotiationSession: input.runNegotiationSession,
    handoffReloadRequests: input.handoffReloadRequests,
    evaluateSufficiency: input.evaluateSufficiency,
    generateAgentReply: input.generateAgentReply,
    generateStructuredOutput: input.generateStructuredOutput,
    promptRunLookup: input.promptRunLookup,
  });
  await readiness.prepare({
    request: input.request,
    requestRef: input.requestRef,
    orchestratorRun: input.orchestratorRun,
    primaryFlowId: input.primaryFlowId,
    contextRefs: input.contextRefs,
    workspacePath: input.workspacePath,
    toolPolicy: input.toolPolicy,
    runtimeSandbox: input.runtimeSandbox,
    agentRuntimeProfile: input.agentRuntimeProfile,
    runtimeClaim: input.runtimeClaim,
    teamSettings: input.teamSettings,
    handoffFlow: input.handoffFlow,
    continuationState: input.continuationState,
    handoffReloadPlan: input.handoffReloadPlan,
    runtimeKnowledgeEvidence: input.runtimeKnowledgeEvidence,
    effectiveAttachments: input.effectiveAttachments,
    promptRunLookup: input.promptRunLookup,
    routeControl: input.routeControl,
    routeExecutionAuthority: input.routeExecutionAuthority,
  });
}
