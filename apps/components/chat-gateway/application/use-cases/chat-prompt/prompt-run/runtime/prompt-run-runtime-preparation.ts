import type {
  TeamModelSettings,
} from '../../../../../domain/prompt-run/index.js';
import type {
  CollabAgentEntry,
} from '../../../../../domain/prompt-run/index.js';
import type {
  LocalWorkflowDeclaration,
} from '../../../../../domain/prompt-run/index.js';
import type {
  } from '../../../../../domain/prompt-run/index.js';
import type {
  SubAgentRun,
  } from '../../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
  } from '../../../../ports/outbound/runtime/index.js';
import {
  PromptRoute,
  type PromptRuntimeRoute,
  } from '../../../../../domain/prompt-run/index.js';
import type {
  HandoffReloadRequestStore,
} from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type {
  RuntimeExecutionPreparationInput,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';
import {
  type ManifestPreparationResult,
} from '../../runtime-manifest/runtime-manifest-preparation.js';
import {
  createPromptRunRuntimePreparationContext,
  type PromptRunRuntimePreparationContext,
  type PromptRunRuntimePreparationContextInput,
} from './prompt-run-runtime-preparation-collaborators.js';

export type {
  PrepareRuntimeManifest,
  PromptRunRuntimePreparationContext,
  PromptRunRuntimePreparationContextInput,
  RuntimeManifestPreparer,
} from './prompt-run-runtime-preparation-collaborators.js';

export interface PromptRunRuntimePreparationInput {
  readonly route: PromptRuntimeRoute;
  readonly subAgentRun: SubAgentRun;
  readonly providerId?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly teamSettings: TeamModelSettings;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly phaseRequirements?: RuntimeExecutionPreparationInput['phaseRequirements'];
  readonly requestRefId: string;
  readonly primaryFlowId: string;
  readonly userRequest: string;
}

export interface PromptRunRuntimePreparer {
  prepare(input: PromptRunRuntimePreparationInput): ManifestPreparationResult;
}

export class PromptRunRuntimePreparation {
  private constructor(private readonly context: PromptRunRuntimePreparationContext) {}

  static from(input: PromptRunRuntimePreparationContextInput): PromptRunRuntimePreparation {
    return new PromptRunRuntimePreparation(
      createPromptRunRuntimePreparationContext(input),
    );
  }

  prepare(input: PromptRunRuntimePreparationInput): ManifestPreparationResult {
    return this.context.prepareRuntimeManifest(
      this.context.client,
      this.context.runs,
      this.context.prepareRuntimeExecution,
      input.subAgentRun,
      {
        providerId: input.providerId,
        model: input.model,
        workspacePath: input.workspacePath,
        toolPolicy: input.toolPolicy,
        agentRuntimeProfile: input.agentRuntimeProfile,
        claimedAgent: input.runtimeClaim.agent,
        agentCandidates: input.teamSettings.entries,
        contextRefs: input.contextRefs,
        handoffFlow: input.handoffFlow,
        continuationState: input.continuationState,
        handoffReloadPlan: input.handoffReloadPlan,
        handoffReloadRequests: this.context.handoffReloadRequests,
        runtimeKnowledgeEvidence: input.runtimeKnowledgeEvidence,
        phaseRequirements: input.phaseRequirements,
        requestRefId: input.requestRefId,
        route: input.route,
        workAreaIds: input.runtimeClaim.workAreaIds,
        boundFlowIds: input.runtimeClaim.flowIds,
        primaryFlowId: input.primaryFlowId,
        intent: PromptRoute.fromConversationRoute(input.route).contextIntent(),
        evaluateSufficiency: this.context.evaluateSufficiency,
        userRequest: input.userRequest,
      },
    );
  }
}
