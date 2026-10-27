import type { CollabAgentEntry, TeamModelSettings } from '../../../../domain/prompt-run/index.js';
import type { ChatPromptClientPort } from '../../../ports/client/chat-client-port.js';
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
import type { WorkflowAIChatMessage } from '../../../ports/outbound/runtime/runtime-read-model.js';
import type {
  AgentRuntimeDriverExecutionInput,
  AgentExecutionSelection,
} from '../../../ports/outbound/runtime/agent-runtime-driver.js';
import type {
  AgentRuntimeDriverFactoryPort,
  ServerAgentRuntimeDriverRequest,
} from '../../../ports/outbound/runtime/runtime-model-client.js';
import type { ExecutionSurface } from '../../../ports/outbound/runtime/agent-runtime-driver.js';
import type { RuntimeTextStreamPublisher } from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { ManifestPreparationResult } from '../runtime-manifest/runtime-manifest-preparation.js';
import type { RuntimeTextExecutionCollaboration } from '../../../ports/outbound/run/run-response-collaboration.js';
import type { UnifiedRuntimeTextStreamInput } from './unified-runtime-text-stream.js';
import type { RuntimeTextCompletionInput } from './runtime-text-response-completion.js';
import {
  PromptRunRuntimeDriverRequirements,
  type PromptRuntimeRoute,
} from '../../../../domain/prompt-run/index.js';
import type { RuntimeRouteSession } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import type { ExecuteBoundedModelLoop } from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import { CodexCredentialSandboxReconciliation } from '../../../../domain/prompt-run/runtime/codex-credential-sandbox-reconciliation.js';
import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';

export interface RuntimeTextResponseGenerationInput {
  readonly client: ChatPromptClientPort;
  readonly agentRuntimeDriverFactory: AgentRuntimeDriverFactoryPort;
  readonly runs: RuntimeTextExecutionCollaboration;
  readonly clientPublisher: RuntimeTextStreamPublisher;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRun: SubAgentRun;
  readonly teamSettings: TeamModelSettings;
  readonly prepared: ManifestPreparationResult;
  readonly route: Extract<PromptRuntimeRoute, 'status_query' | 'model_response'>;
  readonly instruction: string;
  readonly system: string;
  readonly history: readonly WorkflowAIChatMessage[];
  readonly providerId?: string;
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly executionSurface?: ExecutionSurface;
  readonly outputContractRef?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox: RuntimeFilesystemSandboxPolicy;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeClaim: ChatRuntimeAgentClaim<CollabAgentEntry>;
  readonly continuationState?: SessionContinuationState;
  readonly outputSummary: string;
  readonly completedTraceSummary: string;
  readonly runtimeRouteSession: RuntimeRouteSession;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly cancellationSignal?: AbortSignal;
  readonly executeBoundedModelLoop: ExecuteBoundedModelLoop;
}

export class RuntimeTextExecutionContext {
  private constructor(private readonly input: RuntimeTextResponseGenerationInput) {}

  static from(input: RuntimeTextResponseGenerationInput): RuntimeTextExecutionContext {
    return new RuntimeTextExecutionContext(input);
  }

  driverRequest(): ServerAgentRuntimeDriverRequest {
    const requirements = PromptRunRuntimeDriverRequirements.from(this.input.prepared).snapshot();
    return {
      providers: this.input.teamSettings.modelProviders,
      auth: this.input.teamSettings.modelAuth,
      preferredProviderId: this.input.providerId,
      preferredModel: this.input.model,
      preferredReasoningEffort: this.input.reasoningEffort,
      preferredSurface: this.input.executionSurface,
      requiresNativeHandoff: requirements.requiresNativeHandoff,
      requiresNativeMcp: requirements.requiresNativeMcp,
      runtimeRouteSession: this.input.runtimeRouteSession,
    };
  }

  driverExecutionInput(selection: AgentExecutionSelection): AgentRuntimeDriverExecutionInput {
    const preparedSandbox = this.input.prepared.runtimeAccess.sandbox;
    const selectedProviders = this.input.teamSettings.modelProviders.filter(
      provider => provider.id === selection.modelProviderId,
    );
    const selectedProviderIsOpenAI =
      selectedProviders.length === 1 && selectedProviders[0]?.kind === 'openai';
    const runtimeSandbox =
      selection.surface === 'local_cli' && selectedProviderIsOpenAI
        ? CodexCredentialSandboxReconciliation.reconcile({
            prepared: preparedSandbox,
            gateway: this.input.runtimeSandbox,
          })
        : preparedSandbox;
    return {
      runId: this.input.subAgentRun.id,
      requestRefId: this.input.requestRef.id,
      route: this.input.route,
      instruction: this.input.instruction,
      system: this.input.system,
      history: this.input.history,
      manifest: this.input.prepared.manifest,
      assemblyPlan: this.input.prepared.assemblyPlan,
      handoffPackage: this.input.prepared.handoffPackage,
      continuationState: this.input.continuationState,
      handoffReloadPlan: this.input.prepared.handoffReloadPlan,
      dynamicWorkflow: this.input.prepared.dynamicWorkflow,
      dynamicWorkflowCapabilityCards: this.input.prepared.capabilityCards,
      toolPolicy: this.input.prepared.runtimeAccess.effectiveToolPolicy,
      runtimeSandbox,
      outputContract: { kind: 'text', summary: this.input.outputSummary },
      agentProfile: this.input.agentRuntimeProfile,
      selection,
      runtimeRouteSession: this.input.runtimeRouteSession,
      cancellationSignal: this.input.cancellationSignal,
    };
  }

  streamConsumptionInput(
    events: UnifiedRuntimeTextStreamInput['events'],
  ): UnifiedRuntimeTextStreamInput {
    return {
      events,
      client: this.input.client,
      runs: this.input.runs,
      publisher: this.input.clientPublisher,
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun: this.input.subAgentRun,
      requestRef: this.input.requestRef,
      taskRef: this.input.taskRef,
      cancellationSignal: this.input.cancellationSignal,
    };
  }

  completionInput(subAgentRun: SubAgentRun, reply: string): RuntimeTextCompletionInput {
    return {
      subAgentRun,
      reply,
      outputSummary: this.input.outputSummary,
      traceSummary: this.input.completedTraceSummary,
    };
  }
}
