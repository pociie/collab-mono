// Agent runtime read-model public contract.
//
// This entry exposes runtime outputs, observations, and immutable projections
// needed by orchestrators and UI layers without exposing implementation files.

import type { WorkflowObservation as RuntimeWorkflowObservation } from './domain/quality/index.js';

export type {
  ManagedHandoffContentAvailability,
  ManagedHandoffContentClassification,
  ManagedHandoffContentEvidence,
  ManagedHandoffContentKind,
  SessionHandoffAggregateSnapshot,
  SessionHandoffCapsuleSnapshot,
  SessionHandoffClaimDisposition,
  SessionHandoffLifecycleState,
  SessionHandoffResumeReadinessDecision,
  SessionHandoffResumeReadinessSnapshot,
  SessionHandoffSha256Digest,
} from './domain/session-handoff/index.js';

export type PhaseArchitecturePattern =
  | 'pipeline'
  | 'fan_out_fan_in'
  | 'expert_pool'
  | 'generator_validator'
  | 'supervisor'
  | 'hierarchical_delegation';

export type PhasePatternSelectionConfidence = 'low' | 'medium' | 'high';

export interface AgentRuntimePhaseArchitecturePatternHint {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns: readonly PhaseArchitecturePattern[];
  readonly confidence: PhasePatternSelectionConfidence;
  readonly source: 'report_only';
}

export interface AgentRuntimePhasePatternSelectionReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly recommendedPrimaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns?: readonly PhaseArchitecturePattern[];
  readonly confidence: PhasePatternSelectionConfidence;
  readonly status?: 'report_only';
}

export function projectAgentRuntimePhaseArchitecturePatternHint(
  report: AgentRuntimePhasePatternSelectionReport,
): AgentRuntimePhaseArchitecturePatternHint {
  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    primaryPattern: report.recommendedPrimaryPattern,
    nestedPatterns: [...(report.nestedPatterns ?? [])],
    confidence: report.confidence,
    source: 'report_only',
  };
}

export type PhaseAgentRole =
  | 'coordinator'
  | 'implementer'
  | 'reviewer'
  | 'evaluator'
  | 'synthesizer'
  | 'specialist';

export type AgentRuntimePhaseCapabilityFitDecision = 'fit' | 'partial' | 'blocked';

export type AgentRuntimePhaseToolGrant = 'allowed' | 'requires_approval' | 'forbidden';

export type AgentRuntimePhaseHookTiming =
  | 'before_phase'
  | 'before_validation'
  | 'after_validation'
  | 'on_interruption'
  | 'on_resume';

export interface AgentRuntimePhaseSkillBinding {
  readonly skillId: string;
  readonly source: string;
  readonly purpose: string;
}

export interface AgentRuntimePhaseToolGrantPolicy {
  readonly toolId: string;
  readonly grant: AgentRuntimePhaseToolGrant;
  readonly policyRef: string;
}

export interface AgentRuntimePhaseHookBinding {
  readonly hookId: string;
  readonly timing: AgentRuntimePhaseHookTiming;
  readonly purpose: string;
}

export interface AgentRuntimePhaseAgentRoleRequirement {
  readonly role: PhaseAgentRole;
  readonly responsibility: string;
  readonly requiredCapabilities: readonly string[];
  readonly optionalCapabilities?: readonly string[];
  readonly forbiddenCapabilities?: readonly string[];
  readonly skillBindings?: readonly AgentRuntimePhaseSkillBinding[];
  readonly toolGrants?: readonly AgentRuntimePhaseToolGrantPolicy[];
  readonly hookBindings?: readonly AgentRuntimePhaseHookBinding[];
  readonly outputContract: readonly string[];
}

export interface AgentRuntimePhaseCapabilityBindingReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[];
  readonly decision?: AgentRuntimePhaseCapabilityFitDecision;
  readonly findings?: readonly string[];
  readonly source?: 'report_only';
}

export interface AgentRuntimePhaseCapabilityBindingSnapshot {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[];
  readonly decision: AgentRuntimePhaseCapabilityFitDecision;
  readonly findingCount: number;
  readonly source: 'report_only';
}

export function projectAgentRuntimePhaseCapabilityBindingSnapshot(
  report: AgentRuntimePhaseCapabilityBindingReport,
): AgentRuntimePhaseCapabilityBindingSnapshot {
  const findingCount = report.findings?.length ?? 0;
  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    primaryPattern: report.primaryPattern,
    roleRequirements: report.roleRequirements.map(clonePhaseAgentRoleRequirement),
    decision: report.decision ?? (findingCount > 0 ? 'partial' : 'fit'),
    findingCount,
    source: 'report_only',
  };
}

export type AgentRuntimePhaseInterruptionKind =
  | 'missing_evidence'
  | 'approval_required'
  | 'coordination_required'
  | 'validation_failed'
  | 'boundary_uncertain'
  | 'model_change_required'
  | 'tool_policy_blocked'
  | 'budget_exhausted'
  | 'user_redirected'
  | 'user_cancelled';

export type AgentRuntimePhaseInterruptionOwner =
  | 'framework_harness'
  | 'project_harness'
  | 'agent_runtime'
  | 'conversation'
  | 'chat_gateway';

export type AgentRuntimePhaseInterruptionStatus = 'waiting_resume' | 'blocked' | 'cancelled';

export interface AgentRuntimePhaseResumeMaterial {
  readonly phaseId: string;
  readonly owner: AgentRuntimePhaseInterruptionOwner;
  readonly evidenceRefs: readonly string[];
  readonly requiredNextAction: string;
  readonly missingEvidenceRefs?: readonly string[];
  readonly policyRefs?: readonly string[];
  readonly handoffRefs?: readonly string[];
  readonly coordinationRefs?: readonly string[];
  readonly validationRefs?: readonly string[];
}

export interface AgentRuntimePhaseInterruptionMaterial {
  readonly kind: AgentRuntimePhaseInterruptionKind;
  readonly owner: AgentRuntimePhaseInterruptionOwner;
  readonly status: AgentRuntimePhaseInterruptionStatus;
  readonly summary: string;
  readonly requiredNextAction: string;
  readonly resumeMaterial: AgentRuntimePhaseResumeMaterial;
  readonly source?: 'report_only';
}

export interface AgentRuntimePhaseInterruptionReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly interruptions: readonly AgentRuntimePhaseInterruptionMaterial[];
  readonly findings?: readonly string[];
  readonly source?: 'report_only';
}

export interface AgentRuntimePhaseInterruptionSnapshot {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly interruptions: readonly AgentRuntimePhaseInterruptionMaterial[];
  readonly findingCount: number;
  readonly source: 'report_only';
}

export function projectAgentRuntimePhaseInterruptionSnapshot(
  report: AgentRuntimePhaseInterruptionReport,
): AgentRuntimePhaseInterruptionSnapshot {
  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    interruptions: report.interruptions.map(clonePhaseInterruptionMaterial),
    findingCount: report.findings?.length ?? 0,
    source: 'report_only',
  };
}

export type AgentRuntimeHarnessConfigurationSource =
  | 'framework_harness'
  | 'project_harness'
  | 'personal_harness_settings';

export type AgentRuntimeHarnessConfigurationDecision =
  | 'accepted'
  | 'narrowed'
  | 'default_selected'
  | 'rejected'
  | 'interruption_required';

export type AgentRuntimeHarnessConfigurationConflictReason =
  | 'none'
  | 'allowed_personal_default'
  | 'allowed_personal_narrowing'
  | 'hard_guardrail_weakening'
  | 'project_boundary_override'
  | 'approval_policy_widening'
  | 'sandbox_policy_widening'
  | 'tool_grant_widening'
  | 'ownership_boundary_override'
  | 'unresolved_conflict';

export interface AgentRuntimeHarnessConfigurationResolutionItem {
  readonly configurationKey: string;
  readonly requestedBy: AgentRuntimeHarnessConfigurationSource;
  readonly resolvedBy: AgentRuntimeHarnessConfigurationSource;
  readonly decision: AgentRuntimeHarnessConfigurationDecision;
  readonly reason: AgentRuntimeHarnessConfigurationConflictReason;
  readonly requestedValue?: string;
  readonly resolvedValue?: string;
  readonly evidenceRefs: readonly string[];
  readonly interruptionKind?: AgentRuntimePhaseInterruptionKind;
  readonly requiredNextAction?: string;
}

export interface AgentRuntimeHarnessConfigurationResolutionReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly resolutions: readonly AgentRuntimeHarnessConfigurationResolutionItem[];
  readonly findings?: readonly string[];
  readonly source?: 'report_only';
}

export interface AgentRuntimeHarnessConfigurationResolutionSnapshot {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly resolutions: readonly AgentRuntimeHarnessConfigurationResolutionItem[];
  readonly acceptedCount: number;
  readonly rejectedCount: number;
  readonly interruptionRequiredCount: number;
  readonly findingCount: number;
  readonly source: 'report_only';
}

export function projectAgentRuntimeHarnessConfigurationResolutionSnapshot(
  report: AgentRuntimeHarnessConfigurationResolutionReport,
): AgentRuntimeHarnessConfigurationResolutionSnapshot {
  const resolutions = report.resolutions.map(cloneHarnessConfigurationResolutionItem);
  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    resolutions,
    acceptedCount: resolutions.filter(
      resolution =>
        resolution.decision === 'accepted' ||
        resolution.decision === 'narrowed' ||
        resolution.decision === 'default_selected',
    ).length,
    rejectedCount: resolutions.filter(resolution => resolution.decision === 'rejected').length,
    interruptionRequiredCount: resolutions.filter(
      resolution => resolution.decision === 'interruption_required',
    ).length,
    findingCount: report.findings?.length ?? 0,
    source: 'report_only',
  };
}

export type AgentRuntimePhaseArtifactKind =
  | 'loop_package'
  | 'loop_hook'
  | 'local_skill'
  | 'fitness_script'
  | 'vocabulary'
  | 'example_candidate'
  | 'planning_document';

export type AgentRuntimePhaseArtifactSource =
  | 'resources_artifacts'
  | 'project_harness'
  | 'loop_architecture_artifact'
  | 'agent_runtime_fixture'
  | 'harness_engineering';

export type AgentRuntimePhaseArtifactFitnessStatus =
  | 'accepted'
  | 'advisory_findings'
  | 'missing_evidence'
  | 'not_checked';

export interface AgentRuntimePhaseArtifactFitnessEvidence {
  readonly status: AgentRuntimePhaseArtifactFitnessStatus;
  readonly evidenceRefs: readonly string[];
  readonly checkedBy: readonly string[];
}

export interface AgentRuntimePhaseArtifactBinding {
  readonly artifactId: string;
  readonly artifactKind: AgentRuntimePhaseArtifactKind;
  readonly source: AgentRuntimePhaseArtifactSource;
  readonly path: string;
  readonly purpose: string;
  readonly fitnessEvidence: AgentRuntimePhaseArtifactFitnessEvidence;
}

export interface AgentRuntimePhaseArtifactIntegrationReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly artifactBindings: readonly AgentRuntimePhaseArtifactBinding[];
  readonly findings?: readonly string[];
  readonly source?: 'report_only';
}

export interface AgentRuntimePhaseArtifactIntegrationSnapshot {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly artifactBindings: readonly AgentRuntimePhaseArtifactBinding[];
  readonly acceptedArtifactCount: number;
  readonly advisoryArtifactCount: number;
  readonly missingEvidenceArtifactCount: number;
  readonly findingCount: number;
  readonly source: 'report_only';
}

export function projectAgentRuntimePhaseArtifactIntegrationSnapshot(
  report: AgentRuntimePhaseArtifactIntegrationReport,
): AgentRuntimePhaseArtifactIntegrationSnapshot {
  const artifactBindings = report.artifactBindings.map(clonePhaseArtifactBinding);
  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    artifactBindings,
    acceptedArtifactCount: artifactBindings.filter(
      binding => binding.fitnessEvidence.status === 'accepted',
    ).length,
    advisoryArtifactCount: artifactBindings.filter(
      binding => binding.fitnessEvidence.status === 'advisory_findings',
    ).length,
    missingEvidenceArtifactCount: artifactBindings.filter(
      binding => binding.fitnessEvidence.status === 'missing_evidence',
    ).length,
    findingCount: report.findings?.length ?? 0,
    source: 'report_only',
  };
}

export type AgentRuntimePhaseObservationCategory =
  | 'result_quality'
  | 'validation_outcome'
  | 'tool_use_quality'
  | 'communication_quality'
  | 'interruption_frequency'
  | 'resume_success'
  | 'agent_role_fit'
  | 'skill_usefulness'
  | 'governance_violation'
  | 'cost_and_latency';

export type AgentRuntimePhaseOverallAssessment =
  | 'accepted'
  | 'accepted_with_observations'
  | 'needs_improvement'
  | 'model_change_required';

export type AgentRuntimePhaseImprovementRoute =
  | 'skill_improvement_phase'
  | 'loop_package_improvement_phase'
  | 'module_projection_improvement'
  | 'model_change_proposal';

export interface AgentRuntimePhaseObservationSignal {
  readonly category: AgentRuntimePhaseObservationCategory;
  readonly signals: readonly string[];
}

export interface AgentRuntimePhaseObservationAssessment {
  readonly phaseId: string;
  readonly owner: string;
  readonly observations: readonly AgentRuntimePhaseObservationSignal[];
  readonly overallAssessment: AgentRuntimePhaseOverallAssessment;
  readonly improvementRouting: readonly AgentRuntimePhaseImprovementRoute[];
}

export interface AgentRuntimePhaseObservationReport {
  readonly assessments: readonly AgentRuntimePhaseObservationAssessment[];
  readonly findings?: readonly string[];
  readonly source?: 'report_only';
}

export interface AgentRuntimePhaseObservationSnapshot {
  readonly assessments: readonly AgentRuntimePhaseObservationAssessment[];
  readonly acceptedAssessmentCount: number;
  readonly improvementAssessmentCount: number;
  readonly modelChangeRequiredCount: number;
  readonly routedImprovementCount: number;
  readonly findingCount: number;
  readonly source: 'report_only';
}

export function projectAgentRuntimePhaseObservationSnapshot(
  report: AgentRuntimePhaseObservationReport,
): AgentRuntimePhaseObservationSnapshot {
  const assessments = report.assessments.map(clonePhaseObservationAssessment);
  return {
    assessments,
    acceptedAssessmentCount: assessments.filter(
      assessment =>
        assessment.overallAssessment === 'accepted' ||
        assessment.overallAssessment === 'accepted_with_observations',
    ).length,
    improvementAssessmentCount: assessments.filter(
      assessment => assessment.overallAssessment === 'needs_improvement',
    ).length,
    modelChangeRequiredCount: assessments.filter(
      assessment => assessment.overallAssessment === 'model_change_required',
    ).length,
    routedImprovementCount: assessments.reduce(
      (total, assessment) => total + assessment.improvementRouting.length,
      0,
    ),
    findingCount: report.findings?.length ?? 0,
    source: 'report_only',
  };
}

export type AgentRuntimePhaseRequirementDecision =
  | 'ready'
  | 'review_required'
  | 'interruption_required'
  | 'blocked';

export interface AgentRuntimePhaseRequirementReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns?: readonly PhaseArchitecturePattern[];
  readonly capabilityDecision?: AgentRuntimePhaseCapabilityFitDecision;
  readonly roleRequirements?: readonly AgentRuntimePhaseAgentRoleRequirement[];
  readonly artifactBindings?: readonly AgentRuntimePhaseArtifactBinding[];
  readonly configurationResolutions?: readonly AgentRuntimeHarnessConfigurationResolutionItem[];
  readonly interruptions?: readonly AgentRuntimePhaseInterruptionMaterial[];
  readonly validationRefs?: readonly string[];
  readonly observationCategories?: readonly AgentRuntimePhaseObservationCategory[];
  readonly findings?: readonly string[];
  readonly source?: 'report_only';
}

export interface AgentRuntimePhaseRequirementSnapshot {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns: readonly PhaseArchitecturePattern[];
  readonly capabilityDecision: AgentRuntimePhaseCapabilityFitDecision;
  readonly roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[];
  readonly artifactBindings: readonly AgentRuntimePhaseArtifactBinding[];
  readonly configurationResolutions: readonly AgentRuntimeHarnessConfigurationResolutionItem[];
  readonly interruptions: readonly AgentRuntimePhaseInterruptionMaterial[];
  readonly validationRefs: readonly string[];
  readonly observationCategories: readonly AgentRuntimePhaseObservationCategory[];
  readonly agentRoleCount: number;
  readonly skillBindingCount: number;
  readonly toolGrantCount: number;
  readonly hookBindingCount: number;
  readonly artifactBindingCount: number;
  readonly configurationDecisionCount: number;
  readonly interruptionCount: number;
  readonly validationRefCount: number;
  readonly observationCategoryCount: number;
  readonly findingCount: number;
  readonly decision: AgentRuntimePhaseRequirementDecision;
  readonly source: 'report_only';
}

export function projectAgentRuntimePhaseRequirementSnapshot(
  report: AgentRuntimePhaseRequirementReport,
): AgentRuntimePhaseRequirementSnapshot {
  const roleRequirements = (report.roleRequirements ?? []).map(clonePhaseAgentRoleRequirement);
  const artifactBindings = (report.artifactBindings ?? []).map(clonePhaseArtifactBinding);
  const configurationResolutions = (report.configurationResolutions ?? []).map(
    cloneHarnessConfigurationResolutionItem,
  );
  const interruptions = (report.interruptions ?? []).map(clonePhaseInterruptionMaterial);
  const validationRefs = [...(report.validationRefs ?? [])];
  const observationCategories = [...(report.observationCategories ?? [])];
  const capabilityDecision =
    report.capabilityDecision ?? defaultPhaseRequirementCapabilityDecision(report.findings);
  const findingCount = report.findings?.length ?? 0;

  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    primaryPattern: report.primaryPattern,
    nestedPatterns: [...(report.nestedPatterns ?? [])],
    capabilityDecision,
    roleRequirements,
    artifactBindings,
    configurationResolutions,
    interruptions,
    validationRefs,
    observationCategories,
    agentRoleCount: roleRequirements.length,
    skillBindingCount: countPhaseSkillBindings(roleRequirements),
    toolGrantCount: countPhaseToolGrants(roleRequirements),
    hookBindingCount: countPhaseHookBindings(roleRequirements),
    artifactBindingCount: artifactBindings.length,
    configurationDecisionCount: configurationResolutions.length,
    interruptionCount: interruptions.length,
    validationRefCount: validationRefs.length,
    observationCategoryCount: observationCategories.length,
    findingCount,
    decision: phaseRequirementDecision({
      capabilityDecision,
      artifactBindings,
      configurationResolutions,
      interruptions,
      findingCount,
    }),
    source: 'report_only',
  };
}

export type AgentRuntimePhaseCommunicationMode = 'local_phase_execution' | 'a2a_policy_controlled';

export type AgentRuntimePhaseA2AEligibilityDecision =
  | 'not_selected'
  | 'eligible'
  | 'rejected'
  | 'interruption_required';

export type AgentRuntimePhaseCommunicationMethod =
  | 'direct_handoff'
  | 'orchestrator_delegation'
  | 'parallel_report_aggregation'
  | 'evaluator_feedback'
  | 'quorum_decision'
  | 'route_mediation'
  | 'context_request'
  | 'approval_request'
  | 'coordination_negotiation'
  | 'final_synthesis';

export type AgentRuntimePhaseDynamicDiscoveryBoundary =
  | 'loop_start'
  | 'phase_boundary'
  | 'boundary_uncertain'
  | 'missing_capability';

export type AgentRuntimePhaseDynamicDiscoveryGrant = 'disabled' | 'allowed';

export interface AgentRuntimePhaseA2AContract {
  readonly method: AgentRuntimePhaseCommunicationMethod;
  readonly sourceRole: string;
  readonly targetRoleOrGroup: string;
  readonly purpose: string;
  readonly evidenceRefs: readonly string[];
  readonly expectedResponseContract: string;
  readonly aggregationRule?: string;
  readonly disagreementPolicy?: string;
  readonly budget?: string;
  readonly workerCap?: number;
  readonly maximumRevisionCount?: number;
  readonly interruptionKind?: AgentRuntimePhaseInterruptionKind;
}

export interface AgentRuntimePhaseDynamicDiscoveryPolicy {
  readonly allowedAt: readonly AgentRuntimePhaseDynamicDiscoveryBoundary[];
  readonly agentDiscovery: AgentRuntimePhaseDynamicDiscoveryGrant;
  readonly skillDiscovery: AgentRuntimePhaseDynamicDiscoveryGrant;
  readonly constraints: readonly string[];
}

export interface AgentRuntimeCollaborationPolicyReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns?: readonly PhaseArchitecturePattern[];
  readonly requestedMode?: AgentRuntimePhaseCommunicationMode;
  readonly decisionReasons?: readonly string[];
  readonly rejectedReasons?: readonly string[];
  readonly contracts?: readonly AgentRuntimePhaseA2AContract[];
  readonly riskControls?: readonly string[];
  readonly dynamicDiscovery?: AgentRuntimePhaseDynamicDiscoveryPolicy;
  readonly observationCategories?: readonly AgentRuntimePhaseObservationCategory[];
  readonly findings?: readonly string[];
  readonly source?: 'report_only';
}

export interface AgentRuntimeCollaborationPolicySnapshot {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns: readonly PhaseArchitecturePattern[];
  readonly requestedMode: AgentRuntimePhaseCommunicationMode;
  readonly selectedMode: AgentRuntimePhaseCommunicationMode;
  readonly a2aEligibility: AgentRuntimePhaseA2AEligibilityDecision;
  readonly decisionReasons: readonly string[];
  readonly rejectedReasons: readonly string[];
  readonly contracts: readonly AgentRuntimePhaseA2AContract[];
  readonly riskControls: readonly string[];
  readonly dynamicDiscovery: AgentRuntimePhaseDynamicDiscoveryPolicy;
  readonly observationCategories: readonly AgentRuntimePhaseObservationCategory[];
  readonly contractCount: number;
  readonly riskControlCount: number;
  readonly rejectedReasonCount: number;
  readonly findingCount: number;
  readonly source: 'report_only';
}

export function projectAgentRuntimeCollaborationPolicySnapshot(
  report: AgentRuntimeCollaborationPolicyReport,
): AgentRuntimeCollaborationPolicySnapshot {
  const requestedMode = report.requestedMode ?? 'local_phase_execution';
  const contracts = (report.contracts ?? []).map(clonePhaseA2AContract);
  const dynamicDiscovery = clonePhaseDynamicDiscoveryPolicy(report.dynamicDiscovery);
  const generatedRejectedReasons = a2aRejectedReasons({
    requestedMode,
    decisionReasons: report.decisionReasons ?? [],
    contracts,
    riskControls: report.riskControls ?? [],
  });
  const rejectedReasons = uniqueStrings([
    ...(report.rejectedReasons ?? []),
    ...generatedRejectedReasons,
  ]);
  const a2aEligibility = phaseA2AEligibility({
    requestedMode,
    contracts,
    rejectedReasons,
  });
  const selectedMode: AgentRuntimePhaseCommunicationMode =
    a2aEligibility === 'eligible' ? 'a2a_policy_controlled' : 'local_phase_execution';

  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    primaryPattern: report.primaryPattern,
    nestedPatterns: [...(report.nestedPatterns ?? [])],
    requestedMode,
    selectedMode,
    a2aEligibility,
    decisionReasons: [...(report.decisionReasons ?? [])],
    rejectedReasons,
    contracts,
    riskControls: [...(report.riskControls ?? [])],
    dynamicDiscovery,
    observationCategories: [...(report.observationCategories ?? [])],
    contractCount: contracts.length,
    riskControlCount: report.riskControls?.length ?? 0,
    rejectedReasonCount: rejectedReasons.length,
    findingCount: report.findings?.length ?? 0,
    source: 'report_only',
  };
}

export type AgentRuntimePhaseTelemetryObservationStatus = 'observed' | 'not_observed';

export interface AgentRuntimePhaseTelemetryObservationReport {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly observations: readonly RuntimeWorkflowObservation[];
  readonly source?: 'runtime_observation';
}

export interface AgentRuntimePhaseTelemetryObservationSnapshot {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly observationCount: number;
  readonly runIds: readonly string[];
  readonly declarationIds: readonly string[];
  readonly totalTokenCount: number;
  readonly totalDurationMs: number;
  readonly averageTokenCount: number;
  readonly averageDurationMs: number;
  readonly maxDurationMs: number;
  readonly failedOutcomeCount: number;
  readonly policyOutcomeCount: number;
  readonly costAndLatencyObserved: boolean;
  readonly status: AgentRuntimePhaseTelemetryObservationStatus;
  readonly source: 'runtime_observation';
}

export function projectAgentRuntimePhaseTelemetryObservationSnapshot(
  report: AgentRuntimePhaseTelemetryObservationReport,
): AgentRuntimePhaseTelemetryObservationSnapshot {
  const observations = report.observations;
  const observationCount = observations.length;
  const totalTokenCount = observations.reduce(
    (total, observation) => total + observation.spans.totalTokens,
    0,
  );
  const totalDurationMs = observations.reduce(
    (total, observation) => total + observation.spans.durationMs,
    0,
  );
  return {
    phaseId: report.phaseId,
    phaseName: report.phaseName,
    observationCount,
    runIds: uniqueStrings(observations.map(observation => observation.runId)),
    declarationIds: uniqueStrings(observations.map(observation => observation.declarationId)),
    totalTokenCount,
    totalDurationMs,
    averageTokenCount: average(totalTokenCount, observationCount),
    averageDurationMs: average(totalDurationMs, observationCount),
    maxDurationMs: observations.reduce(
      (max, observation) => Math.max(max, observation.spans.durationMs),
      0,
    ),
    failedOutcomeCount: observations.filter(observation => observation.outcome === 'error').length,
    policyOutcomeCount: observations.filter(
      observation =>
        observation.outcome === 'policy_exceeded' || observation.outcome === 'approval_required',
    ).length,
    costAndLatencyObserved: observationCount > 0,
    status: observationCount > 0 ? 'observed' : 'not_observed',
    source: 'runtime_observation',
  };
}

function average(total: number, count: number): number {
  return count === 0 ? 0 : total / count;
}

function uniqueStrings(items: readonly string[]): readonly string[] {
  return [...new Set(items)];
}

function defaultPhaseRequirementCapabilityDecision(
  findings: readonly string[] | undefined,
): AgentRuntimePhaseCapabilityFitDecision {
  return findings && findings.length > 0 ? 'partial' : 'fit';
}

function countPhaseSkillBindings(
  roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[],
): number {
  return roleRequirements.reduce(
    (total, requirement) => total + (requirement.skillBindings?.length ?? 0),
    0,
  );
}

function countPhaseToolGrants(
  roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[],
): number {
  return roleRequirements.reduce(
    (total, requirement) => total + (requirement.toolGrants?.length ?? 0),
    0,
  );
}

function countPhaseHookBindings(
  roleRequirements: readonly AgentRuntimePhaseAgentRoleRequirement[],
): number {
  return roleRequirements.reduce(
    (total, requirement) => total + (requirement.hookBindings?.length ?? 0),
    0,
  );
}

function phaseRequirementDecision(input: {
  readonly capabilityDecision: AgentRuntimePhaseCapabilityFitDecision;
  readonly artifactBindings: readonly AgentRuntimePhaseArtifactBinding[];
  readonly configurationResolutions: readonly AgentRuntimeHarnessConfigurationResolutionItem[];
  readonly interruptions: readonly AgentRuntimePhaseInterruptionMaterial[];
  readonly findingCount: number;
}): AgentRuntimePhaseRequirementDecision {
  if (
    input.capabilityDecision === 'blocked' ||
    input.interruptions.some(
      interruption => interruption.status === 'blocked' || interruption.status === 'cancelled',
    ) ||
    input.configurationResolutions.some(resolution => resolution.decision === 'rejected')
  ) {
    return 'blocked';
  }

  if (
    input.interruptions.length > 0 ||
    input.configurationResolutions.some(
      resolution => resolution.decision === 'interruption_required',
    )
  ) {
    return 'interruption_required';
  }

  if (
    input.capabilityDecision === 'partial' ||
    input.findingCount > 0 ||
    input.artifactBindings.some(
      binding =>
        binding.fitnessEvidence.status === 'advisory_findings' ||
        binding.fitnessEvidence.status === 'missing_evidence' ||
        binding.fitnessEvidence.status === 'not_checked',
    )
  ) {
    return 'review_required';
  }

  return 'ready';
}

function clonePhaseA2AContract(
  contract: AgentRuntimePhaseA2AContract,
): AgentRuntimePhaseA2AContract {
  return {
    method: contract.method,
    sourceRole: contract.sourceRole,
    targetRoleOrGroup: contract.targetRoleOrGroup,
    purpose: contract.purpose,
    evidenceRefs: [...contract.evidenceRefs],
    expectedResponseContract: contract.expectedResponseContract,
    aggregationRule: contract.aggregationRule,
    disagreementPolicy: contract.disagreementPolicy,
    budget: contract.budget,
    workerCap: contract.workerCap,
    maximumRevisionCount: contract.maximumRevisionCount,
    interruptionKind: contract.interruptionKind,
  };
}

function clonePhaseDynamicDiscoveryPolicy(
  policy: AgentRuntimePhaseDynamicDiscoveryPolicy | undefined,
): AgentRuntimePhaseDynamicDiscoveryPolicy {
  return {
    allowedAt: [...(policy?.allowedAt ?? [])],
    agentDiscovery: policy?.agentDiscovery ?? 'disabled',
    skillDiscovery: policy?.skillDiscovery ?? 'disabled',
    constraints: [...(policy?.constraints ?? [])],
  };
}

function a2aRejectedReasons(input: {
  readonly requestedMode: AgentRuntimePhaseCommunicationMode;
  readonly decisionReasons: readonly string[];
  readonly contracts: readonly AgentRuntimePhaseA2AContract[];
  readonly riskControls: readonly string[];
}): readonly string[] {
  if (input.requestedMode === 'local_phase_execution') {
    return [];
  }

  const reasons: string[] = [];

  if (input.decisionReasons.length === 0) {
    reasons.push('a2a_not_justified');
  }
  if (input.riskControls.length === 0) {
    reasons.push('a2a_missing_risk_controls');
  }
  if (input.contracts.length === 0 || input.contracts.some(contractMissingRequiredField)) {
    reasons.push('a2a_missing_contract');
  }
  if (input.contracts.some(contractRequiresBudgetControl)) {
    reasons.push('a2a_missing_budget');
  }
  if (input.contracts.some(contractRequiresAggregationRule)) {
    reasons.push('a2a_missing_aggregation_rule');
  }
  if (
    input.contracts.length > 1 &&
    !input.contracts.some(contract => contract.method === 'final_synthesis')
  ) {
    reasons.push('a2a_missing_synthesis_contract');
  }

  return uniqueStrings(reasons);
}

function phaseA2AEligibility(input: {
  readonly requestedMode: AgentRuntimePhaseCommunicationMode;
  readonly contracts: readonly AgentRuntimePhaseA2AContract[];
  readonly rejectedReasons: readonly string[];
}): AgentRuntimePhaseA2AEligibilityDecision {
  if (input.requestedMode === 'local_phase_execution') {
    return 'not_selected';
  }
  if (input.rejectedReasons.length > 0) {
    return input.rejectedReasons.includes('a2a_missing_contract')
      ? 'interruption_required'
      : 'rejected';
  }
  return input.contracts.some(contract => contract.interruptionKind)
    ? 'interruption_required'
    : 'eligible';
}

function contractMissingRequiredField(contract: AgentRuntimePhaseA2AContract): boolean {
  return (
    contract.sourceRole.trim().length === 0 ||
    contract.targetRoleOrGroup.trim().length === 0 ||
    contract.purpose.trim().length === 0 ||
    contract.evidenceRefs.length === 0 ||
    contract.expectedResponseContract.trim().length === 0
  );
}

function contractRequiresBudgetControl(contract: AgentRuntimePhaseA2AContract): boolean {
  if (contract.method === 'orchestrator_delegation') {
    return !contract.budget || !contract.workerCap;
  }
  if (contract.method === 'evaluator_feedback') {
    return !contract.budget && !contract.maximumRevisionCount;
  }
  return false;
}

function contractRequiresAggregationRule(contract: AgentRuntimePhaseA2AContract): boolean {
  if (contract.method === 'parallel_report_aggregation') {
    return !contract.aggregationRule;
  }
  if (contract.method === 'quorum_decision') {
    return !contract.disagreementPolicy;
  }
  return false;
}

function clonePhaseAgentRoleRequirement(
  requirement: AgentRuntimePhaseAgentRoleRequirement,
): AgentRuntimePhaseAgentRoleRequirement {
  return {
    role: requirement.role,
    responsibility: requirement.responsibility,
    requiredCapabilities: [...requirement.requiredCapabilities],
    optionalCapabilities: requirement.optionalCapabilities
      ? [...requirement.optionalCapabilities]
      : undefined,
    forbiddenCapabilities: requirement.forbiddenCapabilities
      ? [...requirement.forbiddenCapabilities]
      : undefined,
    skillBindings: requirement.skillBindings?.map(binding => ({ ...binding })),
    toolGrants: requirement.toolGrants?.map(grant => ({ ...grant })),
    hookBindings: requirement.hookBindings?.map(binding => ({ ...binding })),
    outputContract: [...requirement.outputContract],
  };
}

function clonePhaseInterruptionMaterial(
  interruption: AgentRuntimePhaseInterruptionMaterial,
): AgentRuntimePhaseInterruptionMaterial {
  return {
    kind: interruption.kind,
    owner: interruption.owner,
    status: interruption.status,
    summary: interruption.summary,
    requiredNextAction: interruption.requiredNextAction,
    resumeMaterial: clonePhaseResumeMaterial(interruption.resumeMaterial),
    source: 'report_only',
  };
}

function clonePhaseResumeMaterial(
  material: AgentRuntimePhaseResumeMaterial,
): AgentRuntimePhaseResumeMaterial {
  return {
    phaseId: material.phaseId,
    owner: material.owner,
    evidenceRefs: [...material.evidenceRefs],
    requiredNextAction: material.requiredNextAction,
    missingEvidenceRefs: material.missingEvidenceRefs
      ? [...material.missingEvidenceRefs]
      : undefined,
    policyRefs: material.policyRefs ? [...material.policyRefs] : undefined,
    handoffRefs: material.handoffRefs ? [...material.handoffRefs] : undefined,
    coordinationRefs: material.coordinationRefs ? [...material.coordinationRefs] : undefined,
    validationRefs: material.validationRefs ? [...material.validationRefs] : undefined,
  };
}

function cloneHarnessConfigurationResolutionItem(
  resolution: AgentRuntimeHarnessConfigurationResolutionItem,
): AgentRuntimeHarnessConfigurationResolutionItem {
  return {
    configurationKey: resolution.configurationKey,
    requestedBy: resolution.requestedBy,
    resolvedBy: resolution.resolvedBy,
    decision: resolution.decision,
    reason: resolution.reason,
    requestedValue: resolution.requestedValue,
    resolvedValue: resolution.resolvedValue,
    evidenceRefs: [...resolution.evidenceRefs],
    interruptionKind: resolution.interruptionKind,
    requiredNextAction: resolution.requiredNextAction,
  };
}

function clonePhaseArtifactBinding(
  binding: AgentRuntimePhaseArtifactBinding,
): AgentRuntimePhaseArtifactBinding {
  return {
    artifactId: binding.artifactId,
    artifactKind: binding.artifactKind,
    source: binding.source,
    path: binding.path,
    purpose: binding.purpose,
    fitnessEvidence: {
      status: binding.fitnessEvidence.status,
      evidenceRefs: [...binding.fitnessEvidence.evidenceRefs],
      checkedBy: [...binding.fitnessEvidence.checkedBy],
    },
  };
}

function clonePhaseObservationAssessment(
  assessment: AgentRuntimePhaseObservationAssessment,
): AgentRuntimePhaseObservationAssessment {
  return {
    phaseId: assessment.phaseId,
    owner: assessment.owner,
    observations: assessment.observations.map(observation => ({
      category: observation.category,
      signals: [...observation.signals],
    })),
    overallAssessment: assessment.overallAssessment,
    improvementRouting: [...assessment.improvementRouting],
  };
}

export type { ChatRuntimeAgentClaim } from './domain/runtime-session/index.js';
export type {
  AgentRuntimeAgentProject,
  AgentRuntimeArtifactManifest,
  AgentRuntimeMcpRef,
  AgentRuntimeModelConnection,
  AgentRuntimePersonalOverride,
  AgentRuntimeSkillRef,
  AgentRuntimeUserProfile,
} from './domain/runtime-session/index.js';
export { BUILT_IN_WORK_AREAS } from './domain/preset/index.js';
export type { WorkArea } from './domain/preset/index.js';
export { DEFAULT_HARNESS_METRICS } from './domain/preset/index.js';
export type {
  HarnessMetricConfig,
  HarnessMetricId,
  MetricGate,
  MetricMod,
} from './domain/preset/index.js';
export type { ChatRuntimeContextRef } from './domain/context-package/index.js';
export type {
  HandoffPackagePlanSnapshot as HandoffContextPackagePlan,
  HandoffPackageSnapshot as HandoffContextPackage,
} from './domain/handoff/index.js';
export type { RuntimeFilesystemSandboxPolicy } from './domain/tooling/index.js';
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
export type { ExecutionConfidenceReport } from './domain/confidence/index.js';
export type { ConsensusReport } from './domain/confidence/index.js';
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
export type { WorkflowObservation } from './domain/quality/index.js';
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
export type { HandoffEvidenceGateReport } from './domain/handoff/index.js';
export type { RuntimeDriverSessionEvent as AgentRuntimeDriverEvent } from './domain/trace/index.js';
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
  MissionSummaryItem,
  PersonalOverrideItem,
  WorkflowAgentArchitectureCandidate,
  WorkflowAgentArchitectureRelation,
  WorkflowAgentArchitectureRelationKind,
  WorkflowAgentSwarmCandidate,
  WorkflowAgentTopologyProposal,
  WorkflowCoordinationPatternId,
  WorkflowDynamicAgentBlueprint,
  WorkflowPlan,
  WorkflowPatternDecision,
  WorkflowPatternId,
  WorkflowPlanGate,
  WorkflowPlanStep,
  WorkflowPlanTrigger,
  WorkflowTopologyRequirement,
  WorkflowTopologyPatternBinding,
  WorkflowSwarmScheduling,
  WorkflowSwarmSelectionMode,
  WorkflowWarning,
  WorkAreaRole,
} from './domain/workflow-declaration/index.js';
export {
  qualifyMissionWorkflowPlan,
  type MissionWorkflowPlanQualification,
  type MissionWorkflowPlanQualificationInput,
} from './domain/workflow-declaration/index.js';
export type { WorkflowDeclarationImproved } from './domain/events/index.js';
