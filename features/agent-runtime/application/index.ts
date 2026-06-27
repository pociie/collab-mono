// ── Inbound Ports ─────────────────────────────────────────────────────────────
export type { RecordExecutionTrace, RecordExecutionTraceInput, InitExecutionTraceInput } from './ports/inbound/record-execution-trace.js';
export type { RetrieveExecutionTrace } from './ports/inbound/retrieve-execution-trace.js';
export type { ExecuteWorkflow, ExecuteWorkflowInput, ExecuteWorkflowOutcome } from './ports/inbound/execute-workflow.js';
export type { GenerateAgentReply } from './ports/inbound/generate-agent-reply.js';
export type { GenerateStructuredOutput } from './ports/inbound/generate-structured-output.js';
export type { DefineAgent, AgentDefinitionOutcome } from './ports/inbound/define-agent.js';
export type { DeclareWorkflow, WorkflowDeclarationOutcome } from './ports/inbound/declare-workflow.js';
export type { AdjustWorkflowSpec, AdjustWorkflowSpecOutcome } from './ports/inbound/adjust-workflow-spec.js';
export type { AdjustWorkflowPolicy, AdjustWorkflowPolicyOutcome } from './ports/inbound/adjust-workflow-policy.js';
export type { SyncAgentConfiguration, SyncOutcome } from './ports/inbound/sync-agent-configuration.js';
export type { ConfigureHarnessMetrics, HarnessMetricConfigOutcome } from './ports/inbound/configure-harness-metrics.js';
export type { RecordWorkflowObservation } from './ports/inbound/record-workflow-observation.js';
export type {
  InspectContext,
  InspectContextInput,
  InspectContextHandoff,
  ContextAgentRole,
  ContextRequestIntent,
  LoadedContextItem,
  ContextInspectionReport,
  ContextInspectionStatus,
  ContextFinding,
} from './ports/inbound/inspect-context.js';
export type {
  EvaluateContextSufficiency,
  EvaluateContextSufficiencyInput,
} from './ports/inbound/evaluate-context-sufficiency.js';
export type {
  EvaluateExecutionConfidence,
  EvaluateExecutionConfidenceInput,
  ConfidenceAgentCandidate,
  ConfidenceRuntimeManifest,
  ConfidenceVerificationSignals,
} from './ports/inbound/evaluate-execution-confidence.js';
export type {
  ConsensusAgentOutput,
  ValidateAgentConsensus,
  ValidateAgentConsensusInput,
} from './ports/inbound/validate-agent-consensus.js';
export type {
  ContextReviewer,
  ContextReviewInput,
  ContextReviewLoadedItem,
  ContextSufficiencyVerdict,
} from './ports/outbound/context-reviewer.js';
export type { ComputeQualityHeatmap } from './ports/inbound/compute-quality-heatmap.js';
export type { ProposeImprovement, ImprovementProposalOutcome } from './ports/inbound/propose-improvement.js';
export type { AutoApplyImprovement, AutoApplyOutcome } from './ports/inbound/auto-apply-improvement.js';
export type { ApplyImprovement, ApplyImprovementOutcome } from './ports/inbound/apply-improvement.js';
export type { RollbackImprovement, RollbackOutcome } from './ports/inbound/rollback-improvement.js';

// ── Outbound Ports ────────────────────────────────────────────────────────────
export type { AgentTraceRepository } from './ports/outbound/agent-trace-repository.js';
export type {
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
  HarnessMetricConfigRepository,
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
  HarnessSignalGateway,
  RawSignalData,
} from './ports/outbound/repositories.js';
export type { EventPublisher, DomainEvent } from './ports/outbound/event-publisher.js';
export type {
  SessionRunKind,
  SessionRecallKind,
  EnsureSessionInput,
  AppendMessageInput,
  AppendRunInput,
  AppendRunOutputInput,
  AppendTraceInput,
  AppendManifestInput,
  SessionRecallSearchInput,
  SessionRecallHit,
  RunRecallSnapshot,
  SessionLogAppend,
  SessionRecallQuery,
  SessionRecallPort,
} from './ports/outbound/session-recall-port.js';
export type {
  WorkflowExecutionEngine,
  WorkflowExecutionContext,
  WorkflowExecutionEvent,
  WorkflowExecutionRef,
  WorkflowRunResult,
  WorkflowContextItem,
} from './ports/outbound/workflow-execution-engine.js';
export { WORKFLOW_ENGINE_TOKEN } from './ports/outbound/workflow-execution-engine.js';

// ── Outbound Ports: WorkspaceContextHydrator ─────────────────────────────────
export type {
  WorkspaceRef,
  WorkspaceFileRef,
  WorkspaceDirectoryRef,
  HydratedWorkspaceRef,
  HydratedWorkspaceFileRef,
  HydratedWorkspaceDirectoryRef,
  DiscoveredContextFile,
  WorkspaceContextHydratorOptions,
  WorkspaceContextHydrator,
} from './ports/outbound/workspace-context-hydrator.js';

// ── Outbound Ports: WorkflowAIClient ─────────────────────────────────────────
export type {
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIChatInput,
  WorkflowAIChatMessage,
  WorkflowAIContextAttachment,
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
  WorkflowAIToolExecutionProfile,
  WorkflowAIToolPolicy,
} from './ports/outbound/workflow-ai-client.js';
export { WORKFLOW_PLAN_SCHEMA } from './ports/outbound/workflow-ai-client-schema.js';

// ── Application Tool Runtime ─────────────────────────────────────────────────
export {
  DEFAULT_AGENT_TOOL_POLICY,
  agentToolPolicyInstructions,
  planAgentTools,
  resolveAgentToolPolicy,
  withAgentToolResultContext,
} from './tool-runtime/index.js';
export type {
  AgentToolCapability,
  AgentToolContextSnapshot,
  AgentToolDescriptor,
  AgentToolPlan,
  AgentToolPlanItem,
  AgentToolResult,
  AgentToolResultStatus,
} from './tool-runtime/index.js';

// ── Chat Runtime Policy ──────────────────────────────────────────────────────
export {
  DEFAULT_CHAT_RUNTIME_TOOL_POLICY,
  DYNAMIC_CHAT_RUNTIME_FLOW_ID,
  authAliasesForModelProvider,
  inferRequestedWorkAreas,
  resolveChatRuntimeToolPolicy,
  selectRuntimeAgentClaim,
  summarizeAgentRuntimeProfile,
} from './chat-runtime-policy.js';
export type {
  ChatRuntimeAgentClaim,
  ChatRuntimeAgentEntry,
  ChatRuntimeRoute,
  ChatRuntimeTeamSettings,
  ChatRuntimeWorkflowDeclaration,
} from './chat-runtime-policy.js';
export {
  budgetItemsFromRuntimeContext,
  compactChatRuntimeContextRefs,
  loadedContextItemsFromRuntimeContext,
  runtimeContextPrimaryContentLength,
} from './chat-runtime-context.js';
export type {
  ChatRuntimeAgentContext,
  ChatRuntimeContextCompactionResult,
  ChatRuntimeContextRef,
} from './chat-runtime-context.js';
export {
  confidenceTransitionSummary,
  inferChatRuntimeTaskClass,
  traceStatusForConfidenceDecision,
} from './chat-runtime-confidence.js';
export type { ChatRuntimeConfidenceLowAction } from './chat-runtime-confidence.js';
export { createChatRuntimeManifestSnapshot } from './chat-runtime-manifest.js';
export type {
  ChatRuntimeManifestAgent,
  ChatRuntimeManifestHandoff,
  ChatRuntimeManifestSnapshot,
} from './chat-runtime-manifest.js';

// ── Application Model Execution ──────────────────────────────────────────────
export type {
  ModelProviderKind,
  ModelConnectionMethod,
  ModelExecutionProvider,
  ModelExecutionCredential,
  ExecutableModelConnection,
  ExecutableModelConfig,
  ModelSettingsResolution,
  ResolveExecutableModelInput,
} from './model-execution/index.js';
export { resolveExecutableModel } from './model-execution/index.js';

// ── Runtime Agent Profile ───────────────────────────────────────────────────
export type {
  AgentRuntimeAgentProject,
  AgentRuntimeArtifactManifest,
  AgentRuntimeMcpRef,
  AgentRuntimeModelConnection,
  AgentRuntimePersonalOverride,
  AgentRuntimeSkillRef,
  AgentRuntimeUserProfile,
} from './runtime-agent-profile.js';

// ── Use Case: GenerateWorkflowPlan ────────────────────────────────────────────
export {
  createGenerateWorkflowPlanUseCase,
  buildFallbackPlan,
  WorkflowGenerationError,
} from './use-cases/generate-workflow-plan-use-case.js';
export type {
  WorkflowPlan,
  WorkflowPlanStep,
  WorkflowWarning,
  WorkAreaRole,
  WorkflowPlanTrigger,
  WorkflowPlanGate,
  GenerateWorkflowPlanInput,
  GenerateWorkflowPlanOptions,
  GoalSummaryItem,
  HarnessContextItem,
  AgentEntryItem,
  PersonalOverrideItem,
} from './use-cases/generate-workflow-plan-use-case.js';

// ── Use Case Factories ────────────────────────────────────────────────────────
export { createInspectContextUseCase } from './use-cases/inspect-context-use-case.js';
export { createEvaluateContextSufficiencyUseCase } from './use-cases/evaluate-context-sufficiency-use-case.js';
export { createEvaluateExecutionConfidenceUseCase } from './use-cases/evaluate-execution-confidence-use-case.js';
export { createValidateAgentConsensusUseCase } from './use-cases/validate-agent-consensus-use-case.js';
export { createGenerateAgentReplyUseCase } from './use-cases/generate-agent-reply-use-case.js';
export { createGenerateStructuredOutputUseCase } from './use-cases/generate-structured-output-use-case.js';
export type {
  ConfidenceDimensionId,
  ConfidenceDimensionScore,
  ExecutionConfidenceDecision,
  ExecutionTaskClass,
  ExecutionTaskProfile,
  ExecutionConfidenceReport,
  ConsensusDecision,
  ConsensusQuorumStatus,
  ConsensusReport,
} from '../domain/index.js';
export {
  CONFIDENCE_DIMENSION_WEIGHTS,
  DEFAULT_CONFIDENCE_THRESHOLDS,
  DEFAULT_SPAWN_BUDGETS,
} from '../domain/index.js';
export {
  DEFAULT_CONTEXT_BUDGET,
  CRITICAL_BUDGET_KINDS,
  budgetKindForContextKind,
  computeBudgetReport,
  planBudgetCompaction,
} from './context-budget.js';
export type {
  ContextBudgetKind,
  BudgetReport,
  BudgetUsageItem,
  CompactionItem,
  CompactionPlan,
} from './context-budget.js';
export { createRecordExecutionTraceUseCase } from './use-cases/record-execution-trace-use-case.js';
export { createRetrieveExecutionTraceUseCase } from './use-cases/retrieve-execution-trace-use-case.js';
export { createDefineAgentUseCase } from './use-cases/define-agent-use-case.js';
export { createSyncAgentConfigurationUseCase } from './use-cases/sync-agent-configuration-use-case.js';
export { createDeclareWorkflowUseCase } from './use-cases/declare-workflow-use-case.js';
export { createAdjustWorkflowSpecUseCase } from './use-cases/adjust-workflow-spec-use-case.js';
export { createAdjustWorkflowPolicyUseCase } from './use-cases/adjust-workflow-policy-use-case.js';
export { createRefreshWorkflowArtifactsUseCase } from './use-cases/refresh-workflow-artifacts-use-case.js';
export { createConfigureHarnessMetricsUseCase } from './use-cases/configure-harness-metrics-use-case.js';
export { createRecordWorkflowObservationUseCase } from './use-cases/record-workflow-observation-use-case.js';
export { createComputeQualityHeatmapUseCase } from './use-cases/compute-quality-heatmap-use-case.js';
export { createProposeImprovementUseCase } from './use-cases/propose-improvement-use-case.js';
export { createAutoApplyImprovementUseCase } from './use-cases/auto-apply-improvement-use-case.js';
export { createApplyImprovementUseCase } from './use-cases/apply-improvement-use-case.js';
export { createRollbackImprovementUseCase } from './use-cases/rollback-improvement-use-case.js';
export { createExecuteWorkflowUseCase } from './use-cases/execute-workflow-use-case.js';
