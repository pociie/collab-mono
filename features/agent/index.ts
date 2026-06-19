// ── Domain ────────────────────────────────────────────────────────────────────
export type { WorkflowDeclarationImproved } from './domain/events/workflow-declaration-improved.js';

export type {
  AgentTier, AgentInstruction, AgentSkill, AgentMcp, InitScript,
  AgentDefinition,
} from './domain/index.js';
export {
  agentDefined,
  agentScopeExtended, agentScopeNarrowed,
  instructionOverridden,
  skillAddedToAgent, skillRemovedFromAgent,
  mcpConnected, mcpDisconnected,
  initScriptUpdated,
  resolvedInstructions,
  isPersonalOverride, coversScope,
} from './domain/index.js';

export type { TriggerCondition, ContextStrategy, WorkflowSpec } from './domain/index.js';
export { defaultWorkflowSpec } from './domain/index.js';

export type { SessionWait, CoordinationLimit, ExecutionPolicy } from './domain/index.js';
export { defaultExecutionPolicy } from './domain/index.js';

export type { HandoffSpec } from './domain/index.js';
export type { WorkflowArtifacts } from './domain/index.js';
export { artifactsFor } from './domain/index.js';

export type { WorkflowDeclaration } from './domain/index.js';
export {
  flowDeclared,
  flowSpecAdjusted, flowPolicyAdjusted,
  flowArtifactsRefreshed,
  workflowScriptEdited, markdownDocEdited,
  requiresApproval, isFullContextPass,
} from './domain/index.js';

export type { WorkArea } from './domain/index.js';
export { BUILT_IN_WORK_AREAS } from './domain/index.js';

export type { HarnessMetricId, MetricGate, MetricMod, HarnessMetricConfig } from './domain/index.js';
export { DEFAULT_HARNESS_METRICS } from './domain/index.js';

export type { WorkflowObservation } from './domain/index.js';
export type { SignalStatus, SignalTrend, QualitySignal } from './domain/index.js';
export type { QualityGateKind, QualityGate } from './domain/index.js';

export type { ImprovementTarget, ImprovementProposal } from './domain/index.js';
export {
  improvementProposed, improvementAccepted, improvementRejected,
  ImprovementAlreadySettledError,
} from './domain/index.js';

export type { ImprovementPolicy } from './domain/index.js';
export { defaultImprovementPolicy, autoApplyEligible } from './domain/index.js';

export type { AppliedImprovement } from './domain/index.js';
export type { GateCount, ModuleIntensity, HarnessModule, QualityHeatmap } from './domain/index.js';
export { computeHeatmap } from './domain/index.js';

export type { HarnessQualityDashboard } from './domain/index.js';
export {
  heatmapRefreshed, improvementRecorded,
  urgentSignalRaised, urgentSignalResolved,
  hasUrgentSignals, focusedModule,
} from './domain/index.js';

export type { WorkflowQualityProfile } from './domain/index.js';
export {
  observationRecorded,
  assessQuality, proposeImprovements,
  proposalAddedToProfile, improvementApplied,
  gateAdded, hasBlockingSignals, isImprovable,
} from './domain/index.js';

// ── Application ───────────────────────────────────────────────────────────────
export type {
  DefineAgent, AgentDefinitionOutcome,
  DeclareWorkflow, WorkflowDeclarationOutcome,
  AdjustWorkflowSpec, AdjustWorkflowSpecOutcome,
  AdjustWorkflowPolicy, AdjustWorkflowPolicyOutcome,
  SyncAgentConfiguration, SyncOutcome,
  ConfigureHarnessMetrics, HarnessMetricConfigOutcome,
  RecordWorkflowObservation,
  ComputeQualityHeatmap,
  ProposeImprovement, ImprovementProposalOutcome,
  AutoApplyImprovement, AutoApplyOutcome,
  ApplyImprovement, ApplyImprovementOutcome,
  RollbackImprovement, RollbackOutcome,
} from './application/index.js';

export type {
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
  HarnessMetricConfigRepository,
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
  HarnessSignalGateway,
  RawSignalData,
  EventPublisher,
  DomainEvent,
} from './application/index.js';

export type {
  WorkflowExecutionRef,
} from './application/index.js';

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
} from './application/index.js';
export { WORKFLOW_PLAN_SCHEMA } from './application/index.js';

export {
  DEFAULT_AGENT_TOOL_POLICY,
  agentToolPolicyInstructions,
  planAgentTools,
  resolveAgentToolPolicy,
  withAgentToolResultContext,
} from './application/index.js';
export type {
  AgentToolCapability,
  AgentToolContextSnapshot,
  AgentToolDescriptor,
  AgentToolPlan,
  AgentToolPlanItem,
  AgentToolResult,
  AgentToolResultStatus,
} from './application/index.js';

export type {
  ModelProviderKind,
  ModelConnectionMethod,
  ModelExecutionProvider,
  ModelExecutionCredential,
  ExecutableModelConnection,
  ExecutableModelConfig,
  ModelSettingsResolution,
  ResolveExecutableModelInput,
} from './application/index.js';
export { resolveExecutableModel } from './application/index.js';
export {
  createGenerateWorkflowPlanUseCase,
  buildFallbackPlan,
  WorkflowGenerationError,
} from './application/index.js';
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
} from './application/index.js';

export {
  createDefineAgentUseCase,
  createSyncAgentConfigurationUseCase,
  createDeclareWorkflowUseCase,
  createAdjustWorkflowSpecUseCase,
  createAdjustWorkflowPolicyUseCase,
  createRefreshWorkflowArtifactsUseCase,
  createConfigureHarnessMetricsUseCase,
  createRecordWorkflowObservationUseCase,
  createComputeQualityHeatmapUseCase,
  createProposeImprovementUseCase,
  createAutoApplyImprovementUseCase,
  createApplyImprovementUseCase,
  createRollbackImprovementUseCase,
} from './application/index.js';

// ── Agent-side Model Execution Adapters ─────────────────────────────────────
export {
  createWorkflowAIClientForModel,
} from './adapters/outbound/model-execution/workflow-ai-client-factory.js';
export type {
  CreateWorkflowAIClientInput,
  WorkflowAIClientCreation,
} from './adapters/outbound/model-execution/workflow-ai-client-factory.js';
export {
  NodeCliCommandRunner,
} from './adapters/outbound/model-execution/cli-command-runner.js';
export type {
  CliCommand,
  CliCommandResult,
  CliCommandRunner,
  NodeCliCommandRunnerOptions,
} from './adapters/outbound/model-execution/cli-command-runner.js';
