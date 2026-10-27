import type { TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../domain/prompt-run/index.js';
import type {} from '../../../../domain/prompt-run/index.js';
import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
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
import type { StatusReportRunOpeningInput } from './status-report-run-opening.js';
import type { StatusReportRuntimePreparationInput } from './status-report-runtime-preparation.js';
import type { StatusReportPreExecutionInterruptionInput } from './status-report-pre-execution-interruption-response.js';
import type { StatusReportAnswerGenerationInput } from './status-report-answer-generation.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';

type StatusReportPreExecutionInterruption =
  StatusReportPreExecutionInterruptionInput['interruption'];

export interface StatusReportExecutionContextInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly content: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly teamSettings: TeamModelSettings;
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly cancellationSignal?: AbortSignal;
}

export class StatusReportExecutionContext {
  private constructor(private readonly input: StatusReportExecutionContextInput) {}

  static from(input: StatusReportExecutionContextInput): StatusReportExecutionContext {
    return new StatusReportExecutionContext(input);
  }

  runOpeningInput(): StatusReportRunOpeningInput {
    return {
      orchestratorRun: this.input.orchestratorRun,
      contextRefs: this.input.contextRefs,
      providerId: this.input.providerId,
      model: this.input.model,
      flowId: this.input.primaryFlowId,
    };
  }

  runtimePreparationInput(subAgentRun: SubAgentRun): StatusReportRuntimePreparationInput {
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
    interruption: StatusReportPreExecutionInterruption,
  ): StatusReportPreExecutionInterruptionInput {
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
  ): StatusReportAnswerGenerationInput {
    return {
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun,
      requestRef: this.input.requestRef,
      taskRef: this.input.taskRef,
      teamSettings: this.input.teamSettings,
      runtimeClaim: this.input.runtimeClaim,
      prepared,
      workspacePath: this.input.workspacePath,
      providerId: this.input.providerId,
      model: this.input.model,
      reasoningEffort: this.input.reasoningEffort,
      executionSurface: this.input.executionSurface,
      toolPolicy: this.input.toolPolicy,
      runtimeSandbox: this.input.runtimeSandbox,
      agentRuntimeProfile: this.input.agentRuntimeProfile,
      continuationState: this.input.continuationState,
      runtimeRouteSession: this.input.runtimeRouteSession,
      cancellationSignal: this.input.cancellationSignal,
      executionScope: this.input.executionScope,
    };
  }
}
