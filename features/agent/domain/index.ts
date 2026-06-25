// ── Confidence ───────────────────────────────────────────────────────────────
export type {
  ConfidenceDimensionId,
  ConfidenceDimensionScore,
} from './confidence/confidence-dimension.js';
export { CONFIDENCE_DIMENSION_WEIGHTS } from './confidence/confidence-dimension.js';
export type {
  ExecutionConfidenceDecision,
  ExecutionTaskClass,
  ExecutionTaskProfile,
  ExecutionConfidenceReport,
} from './confidence/execution-confidence.js';
export {
  DEFAULT_CONFIDENCE_THRESHOLDS,
  DEFAULT_SPAWN_BUDGETS,
} from './confidence/execution-confidence.js';
export type {
  ConsensusDecision,
  ConsensusQuorumStatus,
  ConsensusReport,
} from './confidence/consensus-report.js';

// ── Agent Definition ──────────────────────────────────────────────────────────
export type {
  AgentTier, AgentInstruction, AgentSkill, AgentMcp, InitScript,
  AgentDefinition,
} from './agent-definition/agent-definition.js';
export {
  agentDefined,
  agentScopeExtended, agentScopeNarrowed,
  instructionOverridden,
  skillAddedToAgent, skillRemovedFromAgent,
  mcpConnected, mcpDisconnected,
  initScriptUpdated,
  resolvedInstructions,
  isPersonalOverride, coversScope,
} from './agent-definition/agent-definition.js';

// ── Workflow Declaration ───────────────────────────────────────────────────────
export type { TriggerCondition, ContextStrategy, WorkflowSpec } from './workflow-declaration/workflow-spec.js';
export { defaultWorkflowSpec } from './workflow-declaration/workflow-spec.js';

export type { RoutingStrategy } from './workflow-declaration/workflow-routing.js';
export { classifyRoutingStrategy, findEntryAgentId } from './workflow-declaration/workflow-routing.js';

export type { SessionWait, CoordinationLimit, ExecutionPolicy } from './workflow-declaration/execution-policy.js';
export { defaultExecutionPolicy } from './workflow-declaration/execution-policy.js';

export type { HandoffSpec } from './workflow-declaration/handoff-spec.js';

export type { WorkflowArtifacts } from './workflow-declaration/workflow-artifacts.js';
export { artifactsFor } from './workflow-declaration/workflow-artifacts.js';

export type { WorkflowDeclaration } from './workflow-declaration/workflow-declaration.js';
export {
  flowDeclared,
  flowSpecAdjusted, flowPolicyAdjusted,
  flowArtifactsRefreshed,
  workflowScriptEdited, markdownDocEdited,
  requiresApproval, isFullContextPass,
} from './workflow-declaration/workflow-declaration.js';

// ── Preset ────────────────────────────────────────────────────────────────────
export type { WorkArea } from './preset/work-area.js';
export { BUILT_IN_WORK_AREAS } from './preset/work-area.js';

export type {
  HarnessMetricId, MetricGate, MetricMod, HarnessMetricConfig,
} from './preset/harness-metric-config.js';
export { DEFAULT_HARNESS_METRICS } from './preset/harness-metric-config.js';

// ── Trace ─────────────────────────────────────────────────────────────────────
export type { AgentTraceEvent, AgentExecutionTrace } from './trace/agent-trace.js';
export { createTrace, appendTraceEvent, completeTrace } from './trace/agent-trace.js';

// ── Quality ───────────────────────────────────────────────────────────────────
export type { WorkflowObservation } from './quality/workflow-observation.js';

export type { SignalStatus, SignalTrend, QualitySignal } from './quality/quality-signal.js';

export type { QualityGateKind, QualityGate } from './quality/quality-gate.js';

export type { ImprovementTarget, ImprovementProposal } from './quality/improvement-proposal.js';
export {
  improvementProposed,
  improvementAccepted, improvementRejected,
  ImprovementAlreadySettledError,
} from './quality/improvement-proposal.js';

export type { ImprovementPolicy } from './quality/improvement-policy.js';
export { defaultImprovementPolicy, autoApplyEligible } from './quality/improvement-policy.js';

export type { AppliedImprovement } from './quality/applied-improvement.js';

export type { GateCount, ModuleIntensity, HarnessModule, QualityHeatmap } from './quality/quality-heatmap.js';
export { computeHeatmap } from './quality/quality-heatmap.js';

export type { HarnessQualityDashboard } from './quality/harness-quality-dashboard.js';
export {
  heatmapRefreshed, improvementRecorded,
  urgentSignalRaised, urgentSignalResolved,
  hasUrgentSignals, focusedModule,
} from './quality/harness-quality-dashboard.js';

export type { WorkflowQualityProfile } from './quality/workflow-quality-profile.js';
export {
  observationRecorded,
  assessQuality, proposeImprovements,
  proposalAddedToProfile, improvementApplied,
  gateAdded,
  hasBlockingSignals, isImprovable,
} from './quality/workflow-quality-profile.js';
