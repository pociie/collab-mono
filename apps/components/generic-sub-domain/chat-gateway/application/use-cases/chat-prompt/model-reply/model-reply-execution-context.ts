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
import type { ConversationExecutionScopeBinding } from '../../../../domain/prompt-run/snapshot/prompt-run-conversation-snapshots.js';
import type { ContextRequiredResponse } from '../../../ports/outbound/hitl/context-required-workflow.js';
import type { ContextRequiredInstructionContext } from '../../../ports/outbound/hitl/context-required-workflow.js';

const PLAN_DOCUMENT_PROFILE_MARKER = '계획 스킬 프로필: plan-document-generation/v1';
const PLAN_DOCUMENT_SKILL_REFS = Object.freeze([
  'artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md',
  'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
  'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/references/plan-document-template.md',
  'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/SKILL.md',
  'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/references/readiness-review-protocol.md',
  'artifacts/agents/agent-operation/skill/planning-and-task-breakdown/SKILL.md',
  'artifacts/agents/agent-operation/skill/planning-and-task-breakdown/references/plan-writing-protocol.md',
  'artifacts/agent-loop/execution-preparation/prompt-assistance/skill/prepare-instruction-envelope/SKILL.md',
  'artifacts/knowledge/ai/prompt-design-and-quality-engineering.md',
]);

type ModelReplyPreExecutionInterruption = ModelReplyPreExecutionInterruptionInput['interruption'];
export interface ModelReplyEffectiveAttachment extends PromptRunPromptFileAttachment {}

export interface ModelReplyExecutionContextInput {
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
  readonly orchestratorRun: OrchestratorRun;
  readonly primaryFlowId: string;
  readonly executionScope: ConversationExecutionScopeBinding;
  readonly content: string;
  readonly history: readonly PromptRunPromptHistoryEntry[];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly effectiveAttachments?: readonly ModelReplyEffectiveAttachment[];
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

  withContextResponse(input: {
    readonly contextRequestId: string;
    readonly response: ContextRequiredResponse;
  }): ModelReplyExecutionContext {
    const content = input.response.content?.trim();
    if (input.response.disposition !== 'provided' || !content) return this;
    return ModelReplyExecutionContext.from({
      ...this.input,
      contextRefs: [
        ...this.input.contextRefs,
        {
          kind: 'chat_message',
          id: input.contextRequestId,
          label: 'HITL 보완 요구사항',
          excerpt: content.slice(0, 240),
          content,
        },
      ],
    });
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
      outputContractRef: this.input.outputContractRef,
      workspacePath: this.input.workspacePath,
      toolPolicy: this.effectiveToolPolicy(),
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
    interruption: ModelReplyPreExecutionInterruption,
  ): ModelReplyPreExecutionInterruptionInput {
    return {
      requestRef: this.input.requestRef,
      taskRef: this.input.taskRef,
      orchestratorRun: this.input.orchestratorRun,
      subAgentRun,
      interruption,
      instructionContext: this.contextRequiredInstructionContext(),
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
      outputContractRef: this.input.outputContractRef,
      workspacePath: this.input.workspacePath,
      toolPolicy: this.effectiveToolPolicy(),
      runtimeSandbox: this.input.runtimeSandbox,
      agentRuntimeProfile: this.input.agentRuntimeProfile,
      continuationState: this.input.continuationState,
      flowId: this.input.primaryFlowId,
      runtimeRouteSession: this.input.runtimeRouteSession,
      cancellationSignal: this.input.cancellationSignal,
      executionScope: this.input.executionScope,
    };
  }

  private effectiveToolPolicy(): WorkflowAIToolPolicy {
    if (this.input.outputContractRef !== 'contract:markdown-document-draft') {
      return this.input.toolPolicy;
    }
    return {
      ...this.input.toolPolicy,
      shellCommand: 'disabled',
      workspaceEdit: 'disabled',
      providerNativeTools: 'disabled',
    };
  }

  private contextRequiredInstructionContext(): ContextRequiredInstructionContext | undefined {
    if (
      this.input.outputContractRef !== 'contract:markdown-document-draft' ||
      !this.input.content.includes(PLAN_DOCUMENT_PROFILE_MARKER)
    ) {
      return undefined;
    }
    return {
      kind: 'plan_document_generation',
      profile: 'plan-document-generation/v1',
      sourceRefs: PLAN_DOCUMENT_SKILL_REFS,
      outputContractRefs: ['contract:markdown-document-draft', 'contract:collab-mission-anchor/v1'],
      retainedAcrossResume: true,
    };
  }
}
