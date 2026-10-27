import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../domain/prompt-run/index.js';
import type {} from '../../../../domain/prompt-run/index.js';
import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { EvaluateContextSufficiency } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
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
import type {
  PromptRunContextRef,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';
import type { ExecutionSurface } from '../../../ports/outbound/runtime/agent-runtime-driver.js';

import type { GenerateAgentReply } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRouteControl } from '../prompt-route/index.js';
import {
  ModelReplyExecutionContext,
  type ModelReplyExecutionContextInput,
} from './model-reply-execution-context.js';
import { PromptRunPreparedExecutionFlow } from '../prompt-run/prepared/prompt-run-prepared-execution-flow.js';
import type { PromptRunLookup } from '../../../ports/outbound/run/prompt-run-lookup.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { ModelReplyAnswerGenerationInput } from './model-reply-answer-generation.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';
import type { ModelReplyPreExecutionInterruptionInput } from './model-reply-pre-execution-interruption-response.js';
import {
  createModelReplyResponseContext,
  type ModelReplyResponseContext,
  type ModelReplyResponseContextInput,
  type ModelReplyResponseDependencies,
} from './model-reply-response-collaborators.js';

export type {
  ModelReplyAnswerGenerator,
  ModelReplyPreExecutionInterruptionPublisher,
  ModelReplyResponseContext,
  ModelReplyResponseContextInput,
  ModelReplyResponseDependencies,
  ModelReplyRouteControlNegotiator,
  ModelReplyRunOpener,
  ModelReplyRuntimePreparer,
} from './model-reply-response-collaborators.js';

type ModelReplyPreExecutionInterruption = ModelReplyPreExecutionInterruptionInput['interruption'];

export interface AnswerModelReplyInput extends ModelReplyResponseDependencies {
  readonly client: ChatPromptClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly content: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly workspacePath?: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
  readonly outputContractRef?: string;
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
  readonly effectiveAttachments?: readonly {
    readonly path: string;
    readonly name: string;
    readonly content?: string;
  }[];
  readonly promptRunLookup: PromptRunLookup;
  readonly routeControl: PromptRouteControl;
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly cancellationSignal?: AbortSignal;
}

export class ModelReplyResponse {
  private constructor(private readonly context: ModelReplyResponseContext) {}

  static from(input: ModelReplyResponseContextInput): ModelReplyResponse {
    return new ModelReplyResponse(createModelReplyResponseContext(input));
  }

  async answer(input: ModelReplyExecutionContextInput): Promise<void> {
    let execution = ModelReplyExecutionContext.from(input);
    const flow = PromptRunPreparedExecutionFlow.from({
      runOpening: this.context.runOpening,
      runtimePreparation: this.context.runtimePreparation,
      preExecutionInterruptionResponse: this.context.preExecutionInterruptionResponse,
      preparedExecution: {
        execute: (preparedInput: ModelReplyAnswerGenerationInput) =>
          this.context.answerGeneration.generate(preparedInput),
      },
      afterRunOpening: subAgentRun => {
        this.context.routeControlNegotiation.open(
          execution.routeControlNegotiationInput(subAgentRun),
        );
      },
    });

    for (let turn = 0; turn < 3; turn += 1) {
      const result = await flow.execute({
        runOpeningInput: () => execution.runOpeningInput(),
        runtimePreparationInput: (subAgentRun: SubAgentRun) =>
          execution.runtimePreparationInput(subAgentRun),
        preExecutionInterruptionInput: (
          subAgentRun: SubAgentRun,
          interruption: ModelReplyPreExecutionInterruption,
        ) => execution.preExecutionInterruptionInput(subAgentRun, interruption),
        preparedExecutionInput: (subAgentRun: SubAgentRun, prepared: ManifestPreparationResult) =>
          execution.answerGenerationInput(subAgentRun, prepared),
      });
      if (
        result.kind !== 'pre_execution_interruption'
        || result.output.kind !== 'context_provided'
      ) {
        return;
      }
      execution = execution.withContextResponse({
        contextRequestId: result.output.contextRequestId,
        response: result.output.response,
      });
    }
    throw new Error('Context-required HITL exceeded the bounded re-evaluation limit.');
  }
}

export async function answerModelReply(input: AnswerModelReplyInput): Promise<void> {
  const response = ModelReplyResponse.from({
    client: input.client,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    agentRuntimeDriverFactory: input.agentRuntimeDriverFactory,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
    prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
    runNegotiationSession: input.runNegotiationSession,
    useUnifiedRuntimeDriver: input.useUnifiedRuntimeDriver,
    executeBoundedModelLoop: input.executeBoundedModelLoop,
    handoffReloadRequests: input.handoffReloadRequests,
    contextRequiredWorkflow: input.contextRequiredWorkflow,
    evaluateSufficiency: input.evaluateSufficiency,
    generateAgentReply: input.generateAgentReply,
  });
  await response.answer({
    requestRef: input.requestRef,
    taskRef: input.taskRef,
    orchestratorRun: input.orchestratorRun,
    content: input.content,
    history: input.history,
    contextRefs: input.contextRefs,
    workspacePath: input.workspacePath,
    providerId: input.providerId,
    model: input.model,
    reasoningEffort: input.reasoningEffort,
    executionSurface: input.executionSurface,
    outputContractRef: input.outputContractRef,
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
    runtimeRouteSession: input.runtimeRouteSession,
    cancellationSignal: input.cancellationSignal,
    primaryFlowId: input.primaryFlowId,
    executionScope: input.executionScope,
  });
}
