import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { CollabAgentEntry } from '../../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../../domain/prompt-run/index.js';
import type {} from '../../../../../domain/prompt-run/index.js';
import type { ChatPromptClientConnectionPort } from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
  ChatRuntimeAgentClaim,
  HandoffReloadPlan,
  RuntimeFilesystemSandboxPolicy,
  RuntimeWorkflowKnowledgeEvidence,
  SessionContinuationState,
  WorkflowAIToolPolicy,
  WorkflowAIReasoningEffort,
} from '../../../../ports/outbound/runtime/index.js';
import type { PromptRunContextRef } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunRouteWorkflowExpectation } from '../readiness/prompt-run-route-workflow-expectation.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { EvaluateContextSufficiency } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ExecutionSurface } from '../../../../ports/outbound/runtime/agent-runtime-driver.js';

import type { PromptRunRouteExecutionHandoffInput } from './prompt-run-route-execution-handoff-types.js';
import {
  projectPromptRunInterruptionProjection,
  type PromptRunInterruptionProjection,
} from './prompt-run-interruption-projection.js';
import type { RuntimeRouteSession } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ConversationExecutionScopeBinding } from '../../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';

export interface PromptRunRouteExecutionBaseHandoffSnapshot {
  readonly client: ChatPromptClientConnectionPort;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly workspacePath?: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
  readonly outputContractRef?: string;
  readonly useUnifiedRuntimeDriver: boolean;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly teamSettings: TeamModelSettings;
  readonly handoffFlow?: LocalWorkflowDeclaration;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly routeWorkflowExpectation: PromptRunRouteWorkflowExpectation;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly interruptionProjection: PromptRunInterruptionProjection;
  readonly evaluateSufficiency: EvaluateContextSufficiency;
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class PromptRunRouteExecutionBaseHandoff {
  private constructor(private readonly input: PromptRunRouteExecutionHandoffInput) {}

  static from(input: PromptRunRouteExecutionHandoffInput): PromptRunRouteExecutionBaseHandoff {
    return new PromptRunRouteExecutionBaseHandoff(input);
  }

  snapshot(): PromptRunRouteExecutionBaseHandoffSnapshot {
    return {
      client: this.input.client,
      requestRef: this.input.requestRef,
      taskRef: this.input.request.taskRef,
      orchestratorRun: this.input.orchestratorRun,
      primaryFlowId: this.input.primaryFlowId,
      contextRefs: this.input.contextRefs,
      workspacePath: this.input.workspacePath,
      providerId: this.input.request.providerId,
      model: this.input.request.model,
      reasoningEffort: this.input.request.reasoningEffort as WorkflowAIReasoningEffort | undefined,
      executionSurface: this.input.executionSurface,
      ...(this.input.request.executionShape?.kind === 'bounded_task'
        ? { outputContractRef: this.input.request.executionShape.outputContractRef }
        : {}),
      useUnifiedRuntimeDriver: this.input.useUnifiedRuntimeDriver,
      toolPolicy: this.input.toolPolicy,
      runtimeSandbox: this.input.runtimeSandbox,
      agentRuntimeProfile: this.input.agentRuntimeProfile,
      runtimeClaim: this.input.runtimeClaim,
      teamSettings: this.input.teamSettings,
      handoffFlow: this.input.handoffFlow,
      continuationState: this.input.continuationState,
      handoffReloadPlan: this.input.handoffReloadPlan,
      runtimeKnowledgeEvidence: this.input.runtimeKnowledgeEvidence,
      routeWorkflowExpectation: this.input.routeWorkflowExpectation,
      executionScope: this.input.executionScope,
      interruptionProjection: projectPromptRunInterruptionProjection({
        requestRefId: this.input.requestRef.id,
        routeWorkflowExpectation: this.input.routeWorkflowExpectation,
      }),
      evaluateSufficiency: this.input.evaluateSufficiency,
      runtimeRouteSession: this.input.runtimeRouteSession,
    };
  }
}
