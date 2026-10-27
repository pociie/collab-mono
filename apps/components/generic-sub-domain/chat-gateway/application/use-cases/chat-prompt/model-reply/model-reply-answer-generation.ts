import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  RuntimeFilesystemSandboxPolicy,
  SessionContinuationState,
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type {
  PromptRunContextRef,
  PromptRunPromptFileAttachment,
  PromptRunPromptHistoryEntry,
} from '../../../../domain/prompt-run/index.js';
import type { ExecutionSurface } from '../../../ports/outbound/runtime/agent-runtime-driver.js';
import type { ChatRuntimeAgentClaim } from '../../../ports/outbound/runtime/index.js';
import {
  PromptRunRouteExecutionProjection,
  PromptRunRuntimeFallbackProjection,
  PromptRunRuntimeTextGenerationOutcome,
  PromptRunTextResponseCompletion,
  PromptRunTextStreamOutcome,
} from '../../../../domain/prompt-run/index.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { PromptRunLookup } from '../../../ports/outbound/run/prompt-run-lookup.js';
import { ModelReplyChatInput } from './model-reply-chat-input.js';
import {
  createModelReplyAnswerGenerationContext,
  type ModelReplyAnswerGenerationContext,
  type ModelReplyAnswerGenerationContextInput,
} from './model-reply-answer-generation-collaborators.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import { UnifiedRuntimeExecutionUnavailableError } from '../runtime-text/unified-runtime-execution-error.js';
import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';

export type {
  LegacyModelReplyStreamConsumer,
  ModelReplyAnswerGenerationContext,
  ModelReplyAnswerGenerationContextInput,
  ModelReplyResponseCompleter,
  RuntimeTextResponseGenerator,
} from './model-reply-answer-generation-collaborators.js';

export interface ModelReplyAnswerGenerationInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly teamSettings: TeamModelSettings;
  readonly prepared: ManifestPreparationResult;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly content: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly effectiveAttachments?: readonly PromptRunPromptFileAttachment[];
  readonly promptRunLookup: PromptRunLookup;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
  readonly outputContractRef?: string;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly continuationState?: SessionContinuationState;
  readonly flowId: string;
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly cancellationSignal?: AbortSignal;
}

export class ModelReplyAnswerGeneration {
  private constructor(private readonly context: ModelReplyAnswerGenerationContext) {}

  static from(input: ModelReplyAnswerGenerationContextInput): ModelReplyAnswerGeneration {
    return new ModelReplyAnswerGeneration(createModelReplyAnswerGenerationContext(input));
  }

  async generate(input: ModelReplyAnswerGenerationInput): Promise<void> {
    if (input.cancellationSignal?.aborted) return;
    this.context.runs.emitRunTrace(
      this.context.client,
      PromptRunRouteExecutionProjection.modelStartedTrace({
        runId: input.subAgentRun.id,
        route: 'model_response',
        providerId: input.providerId,
      }),
    );
    const chatInput = ModelReplyChatInput.from(input);
    const completion = PromptRunTextResponseCompletion.modelReply();

    if (this.context.useUnifiedRuntimeDriver) {
      const unified = await this.context.generateRuntimeText({
        client: this.context.client,
        agentRuntimeDriverFactory: this.context.agentRuntimeDriverFactory,
        runs: this.context.runs,
        clientPublisher: this.context.clientPublisher,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
        orchestratorRun: input.orchestratorRun,
        subAgentRun: input.subAgentRun,
        teamSettings: input.teamSettings,
        runtimeClaim: input.runtimeClaim,
        prepared: input.prepared,
        route: 'model_response',
        instruction: chatInput.instruction,
        system: chatInput.system,
        history: chatInput.messages,
        providerId: input.providerId,
        model: input.model,
        reasoningEffort: input.reasoningEffort,
        executionSurface: input.executionSurface,
        outputContractRef: input.outputContractRef,
        toolPolicy: input.toolPolicy,
        runtimeSandbox: input.runtimeSandbox,
        agentRuntimeProfile: input.agentRuntimeProfile,
        continuationState: input.continuationState,
        outputSummary: completion.outputSummary,
        completedTraceSummary: completion.traceSummary,
        runtimeRouteSession: input.runtimeRouteSession,
        executionScope: input.executionScope,
        cancellationSignal: input.cancellationSignal,
        executeBoundedModelLoop: this.context.executeBoundedModelLoop,
      });
      if (input.cancellationSignal?.aborted) return;
      const generationOutcome = PromptRunRuntimeTextGenerationOutcome.from(unified);
      const completedGeneration = generationOutcome.completedGeneration();
      if (completedGeneration) {
        await this.context.completeResponse({
          client: this.context.client,
          runs: this.context.runs,
          clientPublisher: this.context.clientPublisher,
          prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
          orchestratorRun: input.orchestratorRun,
          prepareCompanionAgentTurn: this.context.prepareCompanionAgentTurn,
          generateAgentReply: this.context.generateAgentReply,
          subAgentRun: completedGeneration.subAgentRun,
          requestRef: input.requestRef,
          taskRef: input.taskRef,
          reply: completedGeneration.reply,
          prepared: input.prepared,
          contextRefs: input.contextRefs,
          providerId: input.providerId,
          model: input.model,
          flowId: input.flowId,
          workspacePath: input.workspacePath,
          toolPolicy: input.toolPolicy,
          runtimeSandbox: input.runtimeSandbox,
          reasoningEffort: input.reasoningEffort,
        });
        return;
      }
      const fallbackGeneration = generationOutcome.fallbackGeneration();
      if (!fallbackGeneration) return;
      this.context.runs.emitRunTrace(
        this.context.client,
        PromptRunRuntimeFallbackProjection.guardrailTrace({
          runId: input.subAgentRun.id,
          reason: fallbackGeneration.reason,
          detail: fallbackGeneration.detail,
        }),
      );
      throw new UnifiedRuntimeExecutionUnavailableError();
    }

    const legacyRequest = {
      ...chatInput.legacyRequest(),
      cancellationSignal: input.cancellationSignal,
    };
    const streamedReply = await this.context.consumeLegacyStream({
      events: this.context.generateAgentReply.conduct(legacyRequest),
      client: this.context.client,
      runs: this.context.runs,
      publisher: this.context.clientPublisher,
      orchestratorRun: input.orchestratorRun,
      subAgentRun: input.subAgentRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      projectTraceEvents: true,
      cancellationSignal: input.cancellationSignal,
    });
    if (input.cancellationSignal?.aborted) return;
    const streamOutcome = PromptRunTextStreamOutcome.from(streamedReply);
    const completedStream = streamOutcome.completedStream();
    if (!completedStream) return;
    await this.context.completeResponse({
      client: this.context.client,
      runs: this.context.runs,
      clientPublisher: this.context.clientPublisher,
      prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
      orchestratorRun: input.orchestratorRun,
      prepareCompanionAgentTurn: this.context.prepareCompanionAgentTurn,
      generateAgentReply: this.context.generateAgentReply,
      subAgentRun: completedStream.subAgentRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      reply: completedStream.reply,
      prepared: input.prepared,
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
      workspacePath: input.workspacePath,
      toolPolicy: input.toolPolicy,
      runtimeSandbox: input.runtimeSandbox,
      reasoningEffort: input.reasoningEffort,
      subAgentCompletion: completion,
    });
  }
}
