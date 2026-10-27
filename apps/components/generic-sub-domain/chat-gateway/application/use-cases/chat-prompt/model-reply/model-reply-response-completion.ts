import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '../../../ports/outbound/runtime/index.js';
import type {
  GenerateAgentReply,
  PrepareCompanionAgentTurn,
  PrepareDynamicWorkflowExecution,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { ReplyCompletionPublisher } from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import { materializeDynamicWorkflowCompanionRuns } from '../dynamic-workflow/dynamic-workflow-run-materializer.js';
import { runDynamicWorkflowCompanions } from '../dynamic-workflow/dynamic-workflow-companion-executor.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { ModelReplyCompletionCollaboration } from '../../../ports/outbound/run/run-response-collaboration.js';
import type { PromptRunTextResponseCompletionDescription } from '../../../../domain/prompt-run/index.js';
import {
  createModelReplyResponseCompletionContext,
  type ModelReplyResponseCompletionContext,
  type ModelReplyResponseCompletionContextInput,
} from './model-reply-response-completion-collaborators.js';

export type {
  ModelReplyFinalAnswerCompleter,
  ModelReplyResponseCompletionContext,
  ModelReplyResponseCompletionContextInput,
  ModelReplySubAgentCompleter,
} from './model-reply-response-completion-collaborators.js';

export interface CompleteModelReplyResponseInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly reply: string;
  readonly prepared: ManifestPreparationResult;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId: string;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
  readonly subAgentCompletion?: PromptRunTextResponseCompletionDescription;
}

export interface CompleteModelReplyResponseCommand extends CompleteModelReplyResponseInput {
  readonly client: ChatPromptClientPort;
  readonly runs: ModelReplyCompletionCollaboration;
  readonly clientPublisher: ReplyCompletionPublisher;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly generateAgentReply: GenerateAgentReply;
}

export class ModelReplyResponseCompletion {
  private constructor(private readonly context: ModelReplyResponseCompletionContext) {}

  static from(input: ModelReplyResponseCompletionContextInput): ModelReplyResponseCompletion {
    return new ModelReplyResponseCompletion(createModelReplyResponseCompletionContext(input));
  }

  async complete(input: CompleteModelReplyResponseInput): Promise<SubAgentRun> {
    let subAgentRun = input.subAgentRun;
    if (input.subAgentCompletion) {
      subAgentRun = this.context.subAgentCompletion.complete({
        subAgentRun,
        reply: input.reply,
        outputSummary: input.subAgentCompletion.outputSummary,
        traceSummary: input.subAgentCompletion.traceSummary,
      });
    }

    const companionBatch = materializeDynamicWorkflowCompanionRuns({
      prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
      client: this.context.client,
      runs: this.context.runs,
      orchestratorRun: input.orchestratorRun,
      primaryRun: subAgentRun,
      requestRefId: input.requestRef.id,
      route: 'model_response',
      dynamicWorkflow: input.prepared.dynamicWorkflow,
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
    });
    const companionExecution = await runDynamicWorkflowCompanions({
      client: this.context.client,
      runs: this.context.runs,
      prepareCompanionAgentTurn: this.context.prepareCompanionAgentTurn,
      prepareDynamicWorkflowExecution: this.context.prepareDynamicWorkflowExecution,
      orchestratorRun: input.orchestratorRun,
      companionBatch,
      workspacePath: input.workspacePath,
      toolPolicy: input.toolPolicy,
      runtimeSandbox: input.runtimeSandbox,
      generateAgentReply: this.context.generateAgentReply,
      reasoningEffort: input.reasoningEffort,
    });
    this.context.runs.emitConsensusTrace(this.context.client, input.orchestratorRun);
    if (!companionExecution.settled) {
      throw new Error(
        `Dynamic workflow did not settle every goal agent: ${companionExecution.findings.join(', ')}`,
      );
    }
    const settledReply =
      companionExecution.completedRuns.length > 0
        ? [
            input.reply,
            '',
            'Goal agent settlement:',
            ...companionExecution.completedRuns.map(
              run => `- ${run.label}: ${run.output?.summary ?? run.status}`,
            ),
          ].join('\n')
        : input.reply;
    this.context.finalAnswerCompletion.complete({
      orchestratorRun: input.orchestratorRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      reply: settledReply,
    });
    return subAgentRun;
  }
}

export async function completeModelReplyResponse(
  input: CompleteModelReplyResponseCommand,
): Promise<SubAgentRun> {
  return ModelReplyResponseCompletion.from({
    client: input.client,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    prepareDynamicWorkflowExecution: input.prepareDynamicWorkflowExecution,
    prepareCompanionAgentTurn: input.prepareCompanionAgentTurn,
    generateAgentReply: input.generateAgentReply,
  }).complete(input);
}
