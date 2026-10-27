import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../domain/prompt-run/index.js';
import type {} from '../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { WorkspaceEditRunOpeningInput } from './workspace-edit-planning-run-opening.js';
import type { WorkspaceEditRouteControlNegotiationInput } from './workspace-edit-route-control-negotiation-opening.js';
import type { WorkspaceEditRuntimePreparationInput } from './workspace-edit-runtime-preparation.js';
import type { WorkspaceEditPreExecutionInterruptionInput } from '../pre-execution/workspace-edit-pre-execution-interruption-response.js';
import type { WorkspaceEditPlanCreationInput } from './workspace-edit-plan-creation.js';
import type { PromptRunLookup } from '../../../ports/outbound/run/prompt-run-lookup.js';
import type { RouteExecutionAuthorityAssessment } from '../../../../domain/prompt-run/index.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

type WorkspaceEditPreExecutionInterruption =
  WorkspaceEditPreExecutionInterruptionInput['interruption'];
export interface WorkspaceEditAttachment extends PromptRunPromptFileAttachment {}

export interface WorkspaceEditPlanningContextInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly content: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly workspacePath: string;
  readonly attachments?: readonly WorkspaceEditAttachment[];
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly providerId?: string;
  readonly model?: string;
  readonly routeControl: WorkspaceEditRouteControlNegotiationInput['routeControl'];
  readonly includePermissionGates?: boolean;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly teamSettings: TeamModelSettings;
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly promptRunLookup: PromptRunLookup;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class WorkspaceEditPlanningContext {
  private constructor(private readonly input: WorkspaceEditPlanningContextInput) {}

  static from(input: WorkspaceEditPlanningContextInput): WorkspaceEditPlanningContext {
    return new WorkspaceEditPlanningContext(input);
  }

  runOpeningInput(): WorkspaceEditRunOpeningInput {
    return {
      orchestratorRun: this.input.orchestratorRun,
      content: this.input.content,
      workspacePath: this.input.workspacePath,
      history: this.input.history,
      contextRefs: this.input.contextRefs,
      attachments: this.input.attachments,
      runtimeClaim: this.input.runtimeClaim,
      providerId: this.input.providerId,
      model: this.input.model,
      flowId: this.input.primaryFlowId,
    };
  }

  routeControlNegotiationInput(primaryRun: SubAgentRun): WorkspaceEditRouteControlNegotiationInput {
    return {
      requestRef: this.input.requestRef,
      orchestratorRun: this.input.orchestratorRun,
      primaryRun,
      routeControl: this.input.routeControl,
    };
  }

  runtimePreparationInput(subAgentRun: SubAgentRun): WorkspaceEditRuntimePreparationInput {
    return {
      subAgentRun,
      providerId: this.input.providerId,
      model: this.input.model,
      workspacePath: this.input.workspacePath,
      toolPolicy: this.input.toolPolicy,
      runtimeSandbox: this.input.runtimeSandbox,
      agentRuntimeProfile: this.input.agentRuntimeProfile,
      runtimeClaim: this.input.runtimeClaim,
      teamSettings: this.input.teamSettings,
      contextRefs: this.input.contextRefs,
      handoffFlow: this.input.handoffFlow,
      continuationState: this.input.continuationState,
      handoffReloadPlan: this.input.handoffReloadPlan,
      runtimeKnowledgeEvidence: this.input.runtimeKnowledgeEvidence,
      requestRefId: this.input.requestRef.id,
      primaryFlowId: this.input.primaryFlowId,
      userRequest: this.input.content,
      runtimeRouteSession: this.input.runtimeRouteSession,
    };
  }

  preExecutionInterruptionInput(
    subAgentRun: SubAgentRun,
    interruption: WorkspaceEditPreExecutionInterruption,
  ): WorkspaceEditPreExecutionInterruptionInput {
    return {
      requestRef: this.input.requestRef,
      taskRef: this.input.taskRef,
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun,
      interruption,
    };
  }

  planCreationInput(subAgentRun: SubAgentRun): WorkspaceEditPlanCreationInput {
    return {
      subAgentRun,
      requestRef: this.input.requestRef,
      taskRef: this.input.taskRef,
      content: this.input.content,
      workspacePath: this.input.workspacePath,
      history: this.input.history,
      contextRefs: this.input.contextRefs,
      attachments: this.input.attachments,
      promptRunLookup: this.input.promptRunLookup,
      claimedAgentInstructions: this.input.runtimeClaim.agent?.agent.instructions,
      model: this.input.model,
      providerId: this.input.providerId,
      runtimeSandbox: this.input.runtimeSandbox,
      routeExecutionAuthority: this.input.routeExecutionAuthority,
    };
  }
}
