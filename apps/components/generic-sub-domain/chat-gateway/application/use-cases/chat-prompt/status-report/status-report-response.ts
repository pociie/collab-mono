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
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type { ExecutionSurface } from '../../../ports/outbound/runtime/agent-runtime-driver.js';

import type { GenerateAgentReply } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import {
  StatusReportExecutionContext,
  type StatusReportExecutionContextInput,
} from './status-report-execution-context.js';
import { PromptRunPreparedExecutionFlow } from '../prompt-run/prepared/prompt-run-prepared-execution-flow.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { StatusReportAnswerGenerationInput } from './status-report-answer-generation.js';
import type { StatusReportPreExecutionInterruptionInput } from './status-report-pre-execution-interruption-response.js';
import {
  createStatusReportResponseContext,
  type StatusReportResponseContext,
  type StatusReportResponseContextInput,
  type StatusReportResponseDependencies,
} from './status-report-response-collaborators.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';

export type {
  StatusReportAnswerGenerator,
  StatusReportPreExecutionInterruptionPublisher,
  StatusReportResponseContext,
  StatusReportResponseContextInput,
  StatusReportResponseDependencies,
  StatusReportRunOpener,
  StatusReportRuntimePreparer,
} from './status-report-response-collaborators.js';

type StatusReportPreExecutionInterruption =
  StatusReportPreExecutionInterruptionInput['interruption'];

export interface AnswerStatusReportInput extends StatusReportResponseDependencies {
  readonly client: ChatPromptClientPort;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly content: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly workspacePath?: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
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
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly cancellationSignal?: AbortSignal;
}

export class StatusReportResponse {
  private constructor(private readonly context: StatusReportResponseContext) {}

  static from(input: StatusReportResponseContextInput): StatusReportResponse {
    return new StatusReportResponse(createStatusReportResponseContext(input));
  }

  async answer(input: StatusReportExecutionContextInput): Promise<void> {
    const execution = StatusReportExecutionContext.from(input);
    await PromptRunPreparedExecutionFlow.from({
      runOpening: this.context.runOpening,
      runtimePreparation: this.context.runtimePreparation,
      preExecutionInterruptionResponse: this.context.preExecutionInterruptionResponse,
      preparedExecution: {
        execute: (preparedInput: StatusReportAnswerGenerationInput) =>
          this.context.answerGeneration.generate(preparedInput),
      },
    }).execute({
      runOpeningInput: () => execution.runOpeningInput(),
      runtimePreparationInput: (subAgentRun: SubAgentRun) =>
        execution.runtimePreparationInput(subAgentRun),
      preExecutionInterruptionInput: (
        subAgentRun: SubAgentRun,
        interruption: StatusReportPreExecutionInterruption,
      ) => execution.preExecutionInterruptionInput(subAgentRun, interruption),
      preparedExecutionInput: (subAgentRun: SubAgentRun, prepared: ManifestPreparationResult) =>
        execution.answerGenerationInput(subAgentRun, prepared),
    });
  }
}

export async function answerStatusReport(input: AnswerStatusReportInput): Promise<void> {
  const response = StatusReportResponse.from({
    client: input.client,
    approvals: input.approvals,
    negotiations: input.negotiations,
    runs: input.runs,
    clientPublisher: input.clientPublisher,
    agentRuntimeDriverFactory: input.agentRuntimeDriverFactory,
    prepareRuntimeExecution: input.prepareRuntimeExecution,
    mergeDynamicWorkflowConsensus: input.mergeDynamicWorkflowConsensus,
    runNegotiationSession: input.runNegotiationSession,
    useUnifiedRuntimeDriver: input.useUnifiedRuntimeDriver,
    executeBoundedModelLoop: input.executeBoundedModelLoop,
    handoffReloadRequests: input.handoffReloadRequests,
    evaluateSufficiency: input.evaluateSufficiency,
    generateAgentReply: input.generateAgentReply,
  });
  await response.answer({
    orchestratorRun: input.orchestratorRun,
    requestRef: input.requestRef,
    taskRef: input.taskRef,
    primaryFlowId: input.primaryFlowId,
    content: input.content,
    contextRefs: input.contextRefs,
    workspacePath: input.workspacePath,
    providerId: input.providerId,
    model: input.model,
    reasoningEffort: input.reasoningEffort,
    executionSurface: input.executionSurface,
    toolPolicy: input.toolPolicy,
    runtimeSandbox: input.runtimeSandbox,
    agentRuntimeProfile: input.agentRuntimeProfile,
    runtimeClaim: input.runtimeClaim,
    teamSettings: input.teamSettings,
    handoffFlow: input.handoffFlow,
    continuationState: input.continuationState,
    handoffReloadPlan: input.handoffReloadPlan,
    runtimeKnowledgeEvidence: input.runtimeKnowledgeEvidence,
    runtimeRouteSession: input.runtimeRouteSession,
    cancellationSignal: input.cancellationSignal,
    executionScope: input.executionScope,
  });
}
