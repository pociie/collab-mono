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
import type {
  RuntimeDeploymentEnvironment,
  RuntimeDevelopmentActivationInput,
  RuntimeEnforcementMode,
  RuntimeEnforcementPostureInput,
} from '../../../domain/decision-gate/index.js';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '../../../domain/tooling/index.js';
import type {
  RuntimeRouteSession,
} from '../../../domain/execution-configuration/runtime-route-session.js';
import type {
  RuntimeRequestExecutionExpressionShadowSnapshot,
} from '../../../domain/runtime-preparation/index.js';

export type {
  RuntimeDeploymentEnvironment,
  RuntimeDevelopmentActivationInput,
  RuntimeEnforcementMode,
  RuntimeEnforcementPostureInput,
};

export interface RuntimeAccessPreparationInput {
  readonly posture?: RuntimeEnforcementPostureInput;
  readonly workspaceRoot?: string;
  readonly artifactRoot?: string;
  readonly sessionRoot?: string;
  readonly tempRoot?: string;
  readonly surface?:
    | 'local_cli'
    | 'openai_agents_sdk'
    | 'strands_agents_sdk'
    | 'workflow_ai_client';
}

export type RuntimePolicyTarget =
  | 'tool'
  | 'hook'
  | 'sandbox'
  | 'grant'
  | 'handoff'
  | 'a2a_lifecycle'
  | 'posture';

export type RuntimePolicyStrength = 'hard_safety' | 'development_gate';

export type RuntimeEvaluatedDecision =
  | 'allow'
  | 'warn'
  | 'require_approval'
  | 'block';

export type RuntimeEffectiveDecision =
  | 'allow'
  | 'allow_with_warning'
  | 'require_approval'
  | 'block';

export interface RuntimeSyntheticDevelopmentApprovalSnapshot {
  readonly kind: 'synthetic_development_approval';
  readonly campaignId: string;
  readonly actor: string;
  readonly reason: string;
  readonly ruleId: string;
  readonly scopeRefs: readonly string[];
  readonly observedAt: number;
  readonly expiresAt: number;
}

export interface RuntimePolicyEvaluationSnapshot {
  readonly ruleId: string;
  readonly target: RuntimePolicyTarget;
  readonly strength: RuntimePolicyStrength;
  readonly enforcementMode: RuntimeEnforcementMode;
  readonly evaluatedDecision: RuntimeEvaluatedDecision;
  readonly effectiveDecision: RuntimeEffectiveDecision;
  readonly wouldBlock: boolean;
  readonly reason?: string;
  readonly remediation?: string;
  readonly scopeRefs: readonly string[];
  readonly observedAt: number;
  readonly syntheticApproval?: RuntimeSyntheticDevelopmentApprovalSnapshot;
}

export interface RuntimeAccessPreparationSnapshot {
  readonly posture: RuntimeEnforcementPostureInput;
  readonly effectiveToolPolicy: WorkflowAIToolPolicy;
  readonly sandbox: RuntimeFilesystemSandboxPolicy;
  readonly evaluations: readonly RuntimePolicyEvaluationSnapshot[];
  readonly effectiveBlockingGuardrail?: RuntimePolicyHookResult;
}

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
  readonly outputContractRef?: string;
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
  readonly runtimeAccess?: RuntimeAccessPreparationInput;
  /** Report-only closure evidence; never interpreted as execution admission. */
  readonly requestExecutionExpressionShadow?: RuntimeRequestExecutionExpressionShadowSnapshot;
  /** Private request-lifetime carrier; never projected into transport/trace. */
  readonly runtimeRouteSession?: RuntimeRouteSession;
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
  readonly runtimeAccess: RuntimeAccessPreparationSnapshot;
  readonly requestExecutionExpressionShadow?: RuntimeRequestExecutionExpressionShadowSnapshot;
}

export interface PrepareRuntimeExecution {
  conduct(input: RuntimeExecutionPreparationInput): RuntimeExecutionPreparation;
}

export type {
  RuntimePreparationTraceItem,
  RuntimePreparationTraceKind,
  RuntimePreparationTraceProjection,
};
