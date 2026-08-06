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
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { ExecutionSurface } from '../../../ports/outbound/runtime/agent-runtime-driver.js';
import type { ModelReplyRunOpeningInput } from './model-reply-run-opening.js';
import type { ModelReplyRouteControlNegotiationInput } from './model-reply-route-control-negotiation-opening.js';
import type { ModelReplyRuntimePreparationInput } from './model-reply-runtime-preparation.js';
import type { ModelReplyPreExecutionInterruptionInput } from './model-reply-pre-execution-interruption-response.js';
import type { ModelReplyAnswerGenerationInput } from './model-reply-answer-generation.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { PromptRunLookup } from '../../../ports/outbound/run/prompt-run-lookup.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';

type ModelReplyPreExecutionInterruption = ModelReplyPreExecutionInterruptionInput['interruption'];
export interface ModelReplyEffectiveAttachment extends PromptRunPromptFileAttachment {}

export interface ModelReplyExecutionContextInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly content: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly effectiveAttachments?: readonly ModelReplyEffectiveAttachment[];
  readonly promptRunLookup: PromptRunLookup;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly continuationState?: SessionContinuationState;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly teamSettings: TeamModelSettings;
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly routeControl: ModelReplyRouteControlNegotiationInput['routeControl'];
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly cancellationSignal?: AbortSignal;
}

export class ModelReplyExecutionContext {
  private constructor(private readonly input: ModelReplyExecutionContextInput) {}

  static from(input: ModelReplyExecutionContextInput): ModelReplyExecutionContext {
    return new ModelReplyExecutionContext(input);
  }

  runOpeningInput(): ModelReplyRunOpeningInput {
    return {
      orchestratorRun: this.input.orchestratorRun,
      runtimeClaim: this.input.runtimeClaim,
      content: this.input.content,
      contextRefs: this.input.contextRefs,
      promptRunLookup: this.input.promptRunLookup,
      providerId: this.input.providerId,
      model: this.input.model,
      flowId: this.input.primaryFlowId,
    };
  }

  routeControlNegotiationInput(primaryRun: SubAgentRun): ModelReplyRouteControlNegotiationInput {
    return {
      requestRef: this.input.requestRef,
      orchestratorRun: this.input.orchestratorRun,
      primaryRun,
      routeControl: this.input.routeControl,
    };
  }

  runtimePreparationInput(subAgentRun: SubAgentRun): ModelReplyRuntimePreparationInput {
    return {
      subAgentRun,
      providerId: this.input.providerId,
      model: this.input.model,
      workspacePath: this.input.workspacePath,
      toolPolicy: this.input.toolPolicy,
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
    interruption: ModelReplyPreExecutionInterruption,
  ): ModelReplyPreExecutionInterruptionInput {
    return {
      requestRef: this.input.requestRef,
      taskRef: this.input.taskRef,
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun,
      interruption,
    };
  }

  answerGenerationInput(
    subAgentRun: SubAgentRun,
    prepared: ManifestPreparationResult,
  ): ModelReplyAnswerGenerationInput {
    return {
      requestRef: this.input.requestRef,
      taskRef: this.input.taskRef,
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun,
      teamSettings: this.input.teamSettings,
      prepared,
      runtimeClaim: this.input.runtimeClaim,
      content: this.input.content,
      history: this.input.history,
      contextRefs: this.input.contextRefs,
      effectiveAttachments: this.input.effectiveAttachments?.map(attachment => ({ ...attachment })),
      promptRunLookup: this.input.promptRunLookup,
      providerId: this.input.providerId,
      model: this.input.model,
      reasoningEffort: this.input.reasoningEffort,
      executionSurface: this.input.executionSurface,
      workspacePath: this.input.workspacePath,
      toolPolicy: this.input.toolPolicy,
      runtimeSandbox: this.input.runtimeSandbox,
      agentRuntimeProfile: this.input.agentRuntimeProfile,
      continuationState: this.input.continuationState,
      flowId: this.input.primaryFlowId,
      runtimeRouteSession: this.input.runtimeRouteSession,
      cancellationSignal: this.input.cancellationSignal,
    };
  }
}
