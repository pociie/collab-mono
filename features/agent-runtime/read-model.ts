// Agent runtime read-model public contract.
//
// This entry exposes runtime outputs, observations, and immutable projections
// needed by orchestrators and UI layers without exposing implementation files.

export type {
  ChatRuntimeAgentClaim,
} from './domain/runtime-session/index.js';
export type {
  AgentRuntimeAgentProject,
  AgentRuntimeArtifactManifest,
  AgentRuntimeMcpRef,
  AgentRuntimeModelConnection,
  AgentRuntimePersonalOverride,
  AgentRuntimeSkillRef,
  AgentRuntimeUserProfile,
} from './domain/runtime-session/index.js';
export {
  BUILT_IN_WORK_AREAS,
} from './domain/preset/index.js';
export type {
  WorkArea,
} from './domain/preset/index.js';
export {
  DEFAULT_HARNESS_METRICS,
} from './domain/preset/index.js';
export type {
  HarnessMetricConfig,
  HarnessMetricId,
  MetricGate,
  MetricMod,
} from './domain/preset/index.js';
export type {
  ChatRuntimeContextRef,
} from './domain/context-package/index.js';
export type {
  HandoffPackagePlanSnapshot as HandoffContextPackagePlan,
  HandoffPackageSnapshot as HandoffContextPackage,
} from './domain/handoff/index.js';
export type {
  RuntimeFilesystemSandboxPolicy,
} from './domain/tooling/index.js';
export type {
  RuntimePreparationTraceItem,
  RuntimePreparationTraceKind,
  RuntimePreparationTraceProjection,
} from './domain/trace/index.js';
export type {
  RuntimeContextFinding as ContextFinding,
  RuntimeContextInspectionReport as ContextInspectionReport,
  RuntimeContextInspectionStatus as ContextInspectionStatus,
  RuntimeContextInspectionIntent as ContextRequestIntent,
  RuntimeContextInspectionLoadedItem as LoadedContextItem,
  ContextSufficiencyVerdict,
} from './domain/context-package/index.js';
export type {
  ExecutionConfidenceReport,
} from './domain/confidence/index.js';
export type {
  ConsensusReport,
} from './domain/confidence/index.js';
export type {
  RuntimeTaskProfile,
  RuntimeWorkflowKnowledgeEvidence,
} from './domain/confidence/index.js';
export type {
  HandoffContextRef,
  HandoffReloadPlan,
  HandoffReloadRequest,
  HandoffReloadRequestReason,
  SessionContinuationState,
} from './domain/handoff/index.js';
export type {
  WorkflowObservation,
} from './domain/quality/index.js';
export type {
  DynamicWorkflowMaterializationAgentCandidate as DynamicWorkflowAgentCandidate,
  DynamicWorkflowMaterializationEdge as DynamicWorkflowEdge,
  DynamicWorkflowMaterializationExpectedOutput as DynamicWorkflowExpectedOutput,
  MaterializedDynamicWorkflowPlan,
} from './domain/workflow-declaration/index.js';
export type {
  DynamicWorkflowDecision,
  DynamicWorkflowNode,
  DynamicWorkflowPlan,
  DynamicWorkflowPlanStatus,
  DynamicWorkflowTrigger,
} from './domain/workflow-declaration/index.js';
export type {
  DynamicWorkflowExecutionPreparation,
  DynamicWorkflowPreparedOutput,
} from './domain/workflow-declaration/index.js';
export type {
  HandoffEvidenceGateReport,
} from './domain/handoff/index.js';
export type {
  RuntimeDriverSessionEvent as AgentRuntimeDriverEvent,
} from './domain/trace/index.js';
export type {
  AgentExecutionSelection,
  AgentRuntimeDriver,
  AgentRuntimeDriverCapabilities,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
  AgentRuntimeOutput,
  ExecutionSurface,
  RuntimeExecutionRoute,
  RuntimeOutputContract,
} from './application/ports/outbound/agent-runtime-driver.js';
export type {
  WorkflowAIReasoningEffort,
  WorkflowAIChatInput,
  WorkflowAIChatMessage,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIContextAttachment,
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
  WorkflowAIToolExecutionProfile,
  WorkflowAIToolPolicy,
} from './domain/runtime-session/index.js';
export type {
  AgentEntryItem,
  GoalSummaryItem,
  HarnessContextItem,
  PersonalOverrideItem,
  WorkflowPlan,
  WorkflowPlanGate,
  WorkflowPlanStep,
  WorkflowPlanTrigger,
  WorkflowWarning,
  WorkAreaRole,
} from './domain/workflow-declaration/index.js';
export type {
  WorkflowDeclarationImproved,
} from './domain/events/index.js';
