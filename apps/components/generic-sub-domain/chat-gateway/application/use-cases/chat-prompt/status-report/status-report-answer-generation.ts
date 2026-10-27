import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  RuntimeFilesystemSandboxPolicy,
  SessionContinuationState,
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { ExecutionSurface } from '../../../ports/outbound/runtime/agent-runtime-driver.js';
import {
  PromptRunRouteExecutionProjection,
  PromptRunRuntimeFallbackProjection,
  PromptRunRuntimeTextGenerationOutcome,
  PromptRunTextResponseCompletion,
  PromptRunTextStreamOutcome,
} from '../../../../domain/prompt-run/index.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import { StatusReportChatInput } from './status-report-chat-input.js';
import {
  createStatusReportAnswerGenerationContext,
  type StatusReportAnswerGenerationContext,
  type StatusReportAnswerGenerationContextInput,
} from './status-report-answer-generation-collaborators.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import { UnifiedRuntimeExecutionUnavailableError } from '../runtime-text/unified-runtime-execution-error.js';
import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';

export type {
  LegacyModelReplyStreamConsumer,
  RuntimeTextResponseGenerator,
  StatusReportAnswerGenerationContext,
  StatusReportAnswerGenerationContextInput,
  StatusReportPublicStatusReader,
  StatusReportResponseCompleter,
} from './status-report-answer-generation-collaborators.js';

export interface StatusReportAnswerGenerationInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly teamSettings: TeamModelSettings;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly prepared: ManifestPreparationResult;
  readonly workspacePath?: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly continuationState?: SessionContinuationState;
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly cancellationSignal?: AbortSignal;
}

export class StatusReportAnswerGeneration {
  private constructor(private readonly context: StatusReportAnswerGenerationContext) {}

  static from(input: StatusReportAnswerGenerationContextInput): StatusReportAnswerGeneration {
    return new StatusReportAnswerGeneration(createStatusReportAnswerGenerationContext(input));
  }

  async generate(input: StatusReportAnswerGenerationInput): Promise<void> {
    if (input.cancellationSignal?.aborted) return;
    this.context.runs.emitRunTrace(
      this.context.client,
      PromptRunRouteExecutionProjection.modelStartedTrace({
        runId: input.subAgentRun.id,
        route: 'status_query',
      }),
    );
    const chatInput = StatusReportChatInput.from({
      publicStatusView: this.context.publicStatusView.current(),
      workspacePath: input.workspacePath,
      model: input.model,
      reasoningEffort: input.reasoningEffort,
      toolPolicy: input.toolPolicy,
      runtimeSandbox: input.runtimeSandbox,
    });

    if (this.context.useUnifiedRuntimeDriver) {
      const completion = PromptRunTextResponseCompletion.statusReport();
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
        route: 'status_query',
        instruction: chatInput.instruction,
        system: chatInput.system,
        history: chatInput.messages,
        providerId: input.providerId,
        model: input.model,
        reasoningEffort: input.reasoningEffort,
        executionSurface: input.executionSurface,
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
        this.context.completeResponse.completeUnified({
          orchestratorRun: input.orchestratorRun,
          requestRef: input.requestRef,
          taskRef: input.taskRef,
          reply: completedGeneration.reply,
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
      cancellationSignal: input.cancellationSignal,
    });
    if (input.cancellationSignal?.aborted) return;
    const streamOutcome = PromptRunTextStreamOutcome.from(streamedReply);
    const completedStream = streamOutcome.completedStream();
    if (!completedStream) return;
    this.context.completeResponse.completeLegacy({
      orchestratorRun: input.orchestratorRun,
      subAgentRun: completedStream.subAgentRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      reply: completedStream.reply,
    });
  }
}
