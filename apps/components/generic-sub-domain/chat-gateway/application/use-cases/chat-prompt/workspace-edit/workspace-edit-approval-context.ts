import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../domain/prompt-run/index.js';
import type {} from '../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun } from '../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { SubmitPromptRequest } from '../../../ports/inbound/prompt-submission-use-case-ports.js';
import type { PromptRunLookup } from '../../../ports/outbound/run/prompt-run-lookup.js';
import type { PromptRouteControl, PromptRouteExecutionAuthority } from '../prompt-route/index.js';
import {
  WorkspaceEditApprovalPath,
  type RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import type { WorkspaceEditAccessBoundaryResolutionInput } from './workspace-edit-access-boundary-resolution.js';
import type {
  WorkspaceEditPlanningPreparationInput,
  WorkspaceEditPlanningPreparationResult,
} from './workspace-edit-planning-preparation.js';
import type { WorkspaceEditApprovalReviewInput } from './workspace-edit-approval-review.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

type WorkspaceEditPlanningSuccess = Extract<
  WorkspaceEditPlanningPreparationResult,
  { readonly ok: true }
>;

export interface WorkspaceEditApprovalContextInput {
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
  readonly effectiveAttachments?: readonly {
    readonly path: string;
    readonly name: string;
    readonly content?: string;
  }[];
  readonly promptRunLookup: PromptRunLookup;
  readonly routeControl: PromptRouteControl;
  readonly routeExecutionAuthority: PromptRouteExecutionAuthority;
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class WorkspaceEditApprovalContext {
  private constructor(private readonly input: WorkspaceEditApprovalContextInput) {}

  static from(input: WorkspaceEditApprovalContextInput): WorkspaceEditApprovalContext {
    return new WorkspaceEditApprovalContext(input);
  }

  approvalPath(): WorkspaceEditApprovalPath {
    return WorkspaceEditApprovalPath.from({
      workspacePath: this.input.workspacePath,
      workspaceEditPolicy: this.input.toolPolicy.workspaceEdit,
    });
  }

  routeExecutionAuthorityFor(workspaceEditRoot: string): RouteExecutionAuthorityAssessment {
    return this.input.routeExecutionAuthority.runtimePolicyFor({
      toolPolicy: this.input.toolPolicy,
      workspacePath: workspaceEditRoot,
    });
  }

  accessBoundaryResolutionInput(
    routeExecutionAuthority: RouteExecutionAuthorityAssessment,
  ): WorkspaceEditAccessBoundaryResolutionInput {
    return {
      orchestratorRun: this.input.orchestratorRun,
      requestRef: this.input.requestRef,
      taskRef: this.input.request.taskRef,
      instruction: this.input.request.content,
      contextRefs: this.input.contextRefs,
      providerId: this.input.request.providerId,
      model: this.input.request.model,
      flowId: this.input.primaryFlowId,
      routeControl: this.input.routeControl,
      routeExecutionAuthority,
    };
  }

  planningPreparationInput(
    workspaceEditRoot: string,
    routeExecutionAuthority: RouteExecutionAuthorityAssessment,
  ): WorkspaceEditPlanningPreparationInput {
    return {
      orchestratorRun: this.input.orchestratorRun,
      requestRef: this.input.requestRef,
      taskRef: this.input.request.taskRef,
      content: this.input.request.content,
      workspacePath: workspaceEditRoot,
      history: this.input.request.history,
      contextRefs: this.input.contextRefs,
      attachments: this.input.effectiveAttachments,
      runtimeClaim: this.input.runtimeClaim,
      providerId: this.input.request.providerId,
      model: this.input.request.model,
      reasoningEffort: this.input.request.reasoningEffort,
      primaryFlowId: this.input.primaryFlowId,
      routeControl: this.input.routeControl,
      routeExecutionAuthority,
      runtimeRouteSession: this.input.runtimeRouteSession,
      promptRunLookup: this.input.promptRunLookup,
      runtimeSandbox: this.input.runtimeSandbox,
      toolPolicy: this.input.toolPolicy,
      agentRuntimeProfile: this.input.agentRuntimeProfile,
      teamSettings: this.input.teamSettings,
      handoffFlow: this.input.handoffFlow,
      continuationState: this.input.continuationState,
      handoffReloadPlan: this.input.handoffReloadPlan,
      runtimeKnowledgeEvidence: this.input.runtimeKnowledgeEvidence,
    };
  }

  approvalReviewInput(
    planningPreparation: WorkspaceEditPlanningSuccess,
    workspaceEditRoot: string,
    routeExecutionAuthority: RouteExecutionAuthorityAssessment,
  ): WorkspaceEditApprovalReviewInput {
    return {
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun: planningPreparation.subAgentRun,
      requestRef: this.input.requestRef,
      taskRef: this.input.request.taskRef,
      workspacePath: workspaceEditRoot,
      teamId: this.input.request.teamId,
      userId: this.input.request.userId,
      contextRefs: this.input.contextRefs,
      providerId: this.input.request.providerId,
      model: this.input.request.model,
      reasoningEffort: this.input.request.reasoningEffort,
      primaryFlowId: this.input.primaryFlowId,
      toolPolicy: this.input.toolPolicy,
      runtimeSandbox: this.input.runtimeSandbox,
      runtimeClaim: this.input.runtimeClaim,
      plan: planningPreparation.plan,
      prepared: planningPreparation.prepared,
      routeControl: this.input.routeControl,
      routeExecutionAuthority,
      runtimeRouteSession: this.input.runtimeRouteSession,
    };
  }
}
