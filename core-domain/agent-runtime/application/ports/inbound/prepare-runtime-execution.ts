import type { AgentRuntimeUserProfile } from '../../runtime-agent-profile.js';
import type {
  BudgetReport,
  ChatRuntimeContextRef,
} from '../../../domain/context-package/index.js';
import type {
  ChatRuntimeManifestAgent,
  ChatRuntimeManifestHandoff,
  ChatRuntimeManifestSnapshot,
} from '../../chat-runtime-manifest.js';
import type {
  ContextAssemblyAgentInput,
  ContextAssemblyHandoffInput,
  ContextAssemblyManifestProjection,
  ContextAssemblyPlan,
  HandoffContextPackage,
} from '../../chat-runtime-assembly.js';
import type { WorkflowAIToolPolicy } from '../outbound/workflow-ai-client.js';
import type {
  ContextInspectionReport,
  ContextRequestIntent,
} from './inspect-context.js';
import type {
  ExecutionConfidenceReport,
} from '../../../domain/confidence/index.js';
import type {
  HandoffReloadPlan,
  SessionContinuationState,
} from '../../../domain/handoff/index.js';
import type {
  RuntimePreparationTraceItem,
  RuntimePreparationTraceKind,
  RuntimePreparationTraceProjection,
} from '../../../domain/trace/index.js';
import type {
  RuntimeWorkflowKnowledgeEvidence,
} from '../../../domain/confidence/index.js';
import type {
  AgentCapabilityCard,
  DynamicWorkflowAgentCandidate,
  DynamicWorkflowPlan,
  MaterializedDynamicWorkflowPlan,
} from './plan-dynamic-workflow.js';
import type {
  RuntimePolicyHookDispatchSummary,
  RuntimePolicyHookResult,
} from '../../runtime-policy-hooks.js';
import type {
  AgentRuntimePhaseRequirementSnapshot,
} from '../../../read-model.js';
import type {
  EvaluateA2AReviewerLifecycleReport,
} from './evaluate-a2a-reviewer-lifecycle.js';
import type {
  A2AReviewerWorkerSynthesisSnapshot,
} from '../../../domain/runtime-collaboration/index.js';

export interface RuntimeExecutionPreparationInput {
  readonly id: string;
  readonly requestRefId: string;
  readonly runId: string;
  readonly manifestId: string;
  readonly route:
    | 'status_query'
    | 'workspace_edit_plan'
    | 'model_response'
    | 'context_request'
    | 'approval_flow'
    | 'agent_configuration'
    | 'workflow_management'
    | 'failure_recovery';
  readonly workspacePath?: string;
  readonly content: string;
  readonly workAreaIds: readonly string[];
  readonly boundFlowIds: readonly string[];
  readonly primaryFlowId: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly manifestInstructions?: string;
  readonly agent?: ContextAssemblyAgentInput & ChatRuntimeManifestAgent;
  readonly agentSource: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
  readonly agentCandidates?: readonly DynamicWorkflowAgentCandidate[];
  readonly contextRefs?: readonly ChatRuntimeContextRef[];
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly handoffFlow?: ContextAssemblyHandoffInput & ChatRuntimeManifestHandoff;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence?: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly phaseRequirements?: readonly AgentRuntimePhaseRequirementSnapshot[];
  readonly a2aReviewerLifecycle?: EvaluateA2AReviewerLifecycleReport;
  readonly a2aReviewerWorkerSynthesis?: A2AReviewerWorkerSynthesisSnapshot;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly intent?: ContextRequestIntent;
}

export interface RuntimeExecutionPreparation {
  readonly id: string;
  readonly assemblyPlan: ContextAssemblyPlan;
  readonly assembly: ContextAssemblyManifestProjection;
  readonly manifest: ChatRuntimeManifestSnapshot;
  readonly budgetReport: BudgetReport;
  readonly handoffPackage?: HandoffContextPackage;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly runtimeKnowledgeEvidence: readonly RuntimeWorkflowKnowledgeEvidence[];
  readonly phaseRequirements?: readonly AgentRuntimePhaseRequirementSnapshot[];
  readonly a2aReviewerLifecycle?: EvaluateA2AReviewerLifecycleReport;
  readonly a2aReviewerWorkerSynthesis?: A2AReviewerWorkerSynthesisSnapshot;
  readonly guardrails: readonly RuntimePolicyHookResult[];
  readonly hookDispatchSummaries: readonly RuntimePolicyHookDispatchSummary[];
  readonly blockingGuardrail?: RuntimePolicyHookResult;
  readonly inspection: ContextInspectionReport;
  readonly confidence: ExecutionConfidenceReport;
  readonly lowConfidenceAction?: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
  readonly dynamicWorkflowPlan?: DynamicWorkflowPlan;
  readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
  readonly capabilityCards: readonly AgentCapabilityCard[];
  readonly traceProjection: RuntimePreparationTraceProjection;
}

export interface PrepareRuntimeExecution {
  conduct(input: RuntimeExecutionPreparationInput): RuntimeExecutionPreparation;
}

export type {
  RuntimePreparationTraceItem,
  RuntimePreparationTraceKind,
  RuntimePreparationTraceProjection,
};
