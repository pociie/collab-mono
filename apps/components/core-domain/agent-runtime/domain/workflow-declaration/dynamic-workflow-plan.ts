import type {
  DynamicWorkflowArtifactSkillRef,
  DynamicWorkflowMaterializationEdge,
  DynamicWorkflowMaterializationNode,
} from './dynamic-workflow-materialization.js';
import {
  DynamicWorkflowPlanExecutionPolicy,
  DynamicWorkflowPlanningConfidenceDecision,
  DynamicWorkflowPlanningRationale,
  type DynamicWorkflowSpawnBudget,
  type DynamicWorkflowApprovalRequirementSource,
  type DynamicWorkflowNodeCountSource,
} from './dynamic-workflow-planning-policy.js';

export type DynamicWorkflowTrigger =
  | 'low_confidence'
  | 'complex_task'
  | 'user_requested_team'
  | 'risk'
  | 'output_contract';

export type DynamicWorkflowDecision =
  | 'single_agent'
  | 'use_registered_agents'
  | 'create_dynamic_agents'
  | 'request_context'
  | 'request_approval'
  | 'stop';

export type DynamicWorkflowArchitecturePattern =
  | 'pipeline'
  | 'fan_out_fan_in'
  | 'expert_pool'
  | 'generator_validator'
  | 'supervisor'
  | 'hierarchical_delegation';

export type DynamicWorkflowPlanStatus =
  | 'planned'
  | 'validated'
  | 'materialized'
  | 'running'
  | 'completed'
  | 'blocked';

export type DynamicWorkflowNode = DynamicWorkflowMaterializationNode;

export type DynamicWorkflowEdge = DynamicWorkflowMaterializationEdge;

export interface DynamicWorkflowRejectedOption {
  readonly role: string;
  readonly reason: string;
}

export interface DynamicWorkflowPlanPolicySnapshot {
  readonly spawnBudget: number;
  readonly requiresApproval: boolean;
  readonly maxParallelism: number;
}

export interface DynamicWorkflowPhaseRequirementPlanningEvidence {
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: DynamicWorkflowArchitecturePattern;
  readonly nestedPatterns: readonly DynamicWorkflowArchitecturePattern[];
  readonly decision: string;
  readonly agentRoleCount: number;
  readonly artifactBindingCount: number;
  readonly configurationDecisionCount: number;
  readonly interruptionCount: number;
  readonly validationRefCount: number;
  readonly observationCategoryCount: number;
  readonly findingCount: number;
  readonly source: 'report_only';
}

export interface DynamicWorkflowArchitectureTradeoffSnapshot {
  readonly quality: string;
  readonly speed: string;
  readonly token: string;
}

export type DynamicWorkflowArchitectureTokenBudgetClass =
  | 'low'
  | 'medium'
  | 'high';

export interface DynamicWorkflowArchitectureSelectionSnapshot {
  readonly phaseRequirementIds: readonly string[];
  readonly primaryPattern: DynamicWorkflowArchitecturePattern;
  readonly nestedPatterns: readonly DynamicWorkflowArchitecturePattern[];
  readonly qualitySpeedTokenTradeoff: DynamicWorkflowArchitectureTradeoffSnapshot;
  readonly tokenBudgetClass: DynamicWorkflowArchitectureTokenBudgetClass;
  readonly parallelismLimit: number;
  readonly aggregationRule: string;
  readonly conflictRule: string;
  readonly synthesisOwner: string;
  readonly workflowGenerationDecision: string;
  readonly runtimeBehaviorBoundary: 'planning_output_only';
  readonly antiPatternGuardrails: readonly string[];
  readonly source: 'phase_requirement';
}

export type DynamicWorkflowSkillPackagePlanningRole =
  | 'loop_operation'
  | 'loop_plan_generation'
  | 'loop_skill_improvement'
  | 'skill_extraction';

export type DynamicWorkflowSkillPackageValidationDepth =
  | 'standard'
  | 'expanded';

export interface DynamicWorkflowSkillPackagePlanningDecisionSnapshot {
  readonly selectedSkillIds: readonly string[];
  readonly selectedSkillCount: number;
  readonly planningRoleHints: readonly DynamicWorkflowSkillPackagePlanningRole[];
  readonly workflowPlanningDecision: string;
  readonly validationDepth: DynamicWorkflowSkillPackageValidationDepth;
  readonly permissionBoundary: 'planning_only_no_runtime_permission';
  readonly source: 'loop_architecture_skill_package';
}

export interface DynamicWorkflowPlan {
  readonly id: string;
  readonly status: DynamicWorkflowPlanStatus;
  readonly trigger: DynamicWorkflowTrigger;
  readonly decision: DynamicWorkflowDecision;
  readonly rationale: string;
  readonly architecture?: DynamicWorkflowArchitectureSelectionSnapshot;
  readonly skillPackagePlanning?: DynamicWorkflowSkillPackagePlanningDecisionSnapshot;
  readonly nodes: readonly DynamicWorkflowNode[];
  readonly edges: readonly DynamicWorkflowEdge[];
  readonly rejectedOptions: readonly DynamicWorkflowRejectedOption[];
  readonly policy: DynamicWorkflowPlanPolicySnapshot;
}

export interface DynamicWorkflowPlanDraftInput {
  readonly id: string;
  readonly trigger: DynamicWorkflowTrigger;
  readonly decision: DynamicWorkflowDecision;
  readonly workflowNodes: DynamicWorkflowNodeCountSource;
  readonly nodes: readonly DynamicWorkflowNode[];
  readonly edges: readonly DynamicWorkflowEdge[];
  readonly rejectedOptions: readonly DynamicWorkflowRejectedOption[];
  readonly spawnBudget: DynamicWorkflowSpawnBudget;
  readonly confidence: DynamicWorkflowApprovalRequirementSource;
  readonly architecture?: DynamicWorkflowArchitectureSelectionSnapshot;
  readonly skillPackagePlanning?: DynamicWorkflowSkillPackagePlanningDecisionSnapshot;
}

export class DynamicWorkflowPlanDraft {
  private constructor(private readonly value: DynamicWorkflowPlan) {}

  static from(input: DynamicWorkflowPlanDraftInput): DynamicWorkflowPlanDraft {
    const planningDecision = DynamicWorkflowPlanningConfidenceDecision.from(input.decision);
    const planningRationale = DynamicWorkflowPlanningRationale.fromWorkflowNodes(input.workflowNodes);
    const executionPolicy = DynamicWorkflowPlanExecutionPolicy.fromWorkflowNodes({
      workflowNodes: input.workflowNodes,
      spawnBudget: input.spawnBudget,
      confidence: input.confidence,
      planningDecision,
    });
    const architecture = input.architecture
      ? cloneArchitectureSelection(input.architecture)
      : undefined;
    const skillPackagePlanning = input.skillPackagePlanning
      ? cloneSkillPackagePlanningDecision(input.skillPackagePlanning)
      : undefined;

    return new DynamicWorkflowPlanDraft({
      id: input.id,
      status: 'planned',
      trigger: input.trigger,
      decision: input.decision,
      rationale: planningRationale.text(),
      ...(architecture ? { architecture } : {}),
      ...(skillPackagePlanning ? { skillPackagePlanning } : {}),
      nodes: input.nodes.map(cloneDynamicWorkflowNode),
      edges: input.edges.map(edge => ({ ...edge })),
      rejectedOptions: input.rejectedOptions.map(option => ({ ...option })),
      policy: executionPolicy.snapshot(),
    });
  }

  snapshot(): DynamicWorkflowPlan {
    const architecture = this.value.architecture
      ? cloneArchitectureSelection(this.value.architecture)
      : undefined;
    const skillPackagePlanning = this.value.skillPackagePlanning
      ? cloneSkillPackagePlanningDecision(this.value.skillPackagePlanning)
      : undefined;
    return {
      ...this.value,
      ...(architecture ? { architecture } : {}),
      ...(skillPackagePlanning ? { skillPackagePlanning } : {}),
      nodes: this.value.nodes.map(cloneDynamicWorkflowNode),
      edges: this.value.edges.map(edge => ({ ...edge })),
      rejectedOptions: this.value.rejectedOptions.map(option => ({ ...option })),
      policy: { ...this.value.policy },
    };
  }
}

export class DynamicWorkflowSkillPackagePlanningDecision {
  private constructor(private readonly value: DynamicWorkflowSkillPackagePlanningDecisionSnapshot) {}

  static fromSkillRefs(
    skillRefs?: readonly DynamicWorkflowArtifactSkillRef[],
  ): DynamicWorkflowSkillPackagePlanningDecision | undefined {
    const selectedSkillIds = selectedLoopArchitectureSkillIds(skillRefs ?? []);
    if (selectedSkillIds.length === 0) return undefined;

    const planningRoleHints = selectedSkillIds.map(roleHintForLoopArchitectureSkill);

    return new DynamicWorkflowSkillPackagePlanningDecision({
      selectedSkillIds,
      selectedSkillCount: selectedSkillIds.length,
      planningRoleHints,
      workflowPlanningDecision: 'use loop architecture skill package roles as workflow planning hints',
      validationDepth: validationDepthForSkillPackagePlanning(planningRoleHints),
      permissionBoundary: 'planning_only_no_runtime_permission',
      source: 'loop_architecture_skill_package',
    });
  }

  snapshot(): DynamicWorkflowSkillPackagePlanningDecisionSnapshot {
    return cloneSkillPackagePlanningDecision(this.value);
  }
}

export class DynamicWorkflowArchitectureSelection {
  private constructor(private readonly value: DynamicWorkflowArchitectureSelectionSnapshot) {}

  static fromPhaseRequirements(input: {
    readonly phaseRequirements?: readonly DynamicWorkflowPhaseRequirementPlanningEvidence[];
    readonly spawnBudget: DynamicWorkflowSpawnBudget;
  }): DynamicWorkflowArchitectureSelection | undefined {
    const phaseRequirements = [...(input.phaseRequirements ?? [])];
    if (phaseRequirements.length === 0) return undefined;

    const roleCount = phaseRequirements.reduce(
      (total, requirement) => total + requirement.agentRoleCount,
      0,
    );
    const evidenceCount = phaseRequirements.reduce(
      (total, requirement) =>
        total
        + requirement.artifactBindingCount
        + requirement.configurationDecisionCount
        + requirement.interruptionCount
        + requirement.validationRefCount
        + requirement.observationCategoryCount
        + requirement.findingCount,
      0,
    );
    const selected = selectPhaseRequirementForArchitecture(phaseRequirements);
    const primaryPattern = selected.primaryPattern;
    const nestedPatterns = aggregateNestedPatterns({
      selected,
      phaseRequirements,
    });

    return new DynamicWorkflowArchitectureSelection({
      phaseRequirementIds: phaseRequirements.map(requirement => requirement.phaseId),
      primaryPattern,
      nestedPatterns,
      qualitySpeedTokenTradeoff: tradeoffForPattern(primaryPattern),
      tokenBudgetClass: tokenBudgetClassForPattern(primaryPattern),
      parallelismLimit: parallelismLimitForPattern({
        pattern: primaryPattern,
        roleCount,
        spawnBudget: input.spawnBudget,
      }),
      aggregationRule: aggregationRuleForPattern(primaryPattern),
      conflictRule: conflictRuleForPattern(primaryPattern),
      synthesisOwner: synthesisOwnerForPattern(primaryPattern),
      workflowGenerationDecision: workflowGenerationDecisionForPattern(primaryPattern),
      runtimeBehaviorBoundary: 'planning_output_only',
      antiPatternGuardrails: guardrailsForPattern({
        pattern: primaryPattern,
        evidenceCount,
      }),
      source: 'phase_requirement',
    });
  }

  snapshot(): DynamicWorkflowArchitectureSelectionSnapshot {
    return cloneArchitectureSelection(this.value);
  }
}

function selectPhaseRequirementForArchitecture(
  phaseRequirements: readonly DynamicWorkflowPhaseRequirementPlanningEvidence[],
): DynamicWorkflowPhaseRequirementPlanningEvidence {
  return phaseRequirements.reduce((selected, candidate) =>
    phaseArchitectureScore(candidate) > phaseArchitectureScore(selected)
      ? candidate
      : selected,
  );
}

function phaseArchitectureScore(
  requirement: DynamicWorkflowPhaseRequirementPlanningEvidence,
): number {
  return requirement.agentRoleCount
    + requirement.artifactBindingCount
    + requirement.configurationDecisionCount
    + requirement.interruptionCount * 3
    + requirement.validationRefCount
    + requirement.observationCategoryCount
    + requirement.findingCount * 2
    + phaseDecisionWeight(requirement.decision)
    + patternEvidenceWeight(requirement.primaryPattern);
}

function phaseDecisionWeight(decision: string): number {
  if (decision === 'blocked') return 6;
  if (decision === 'interruption_required') return 5;
  if (decision === 'review_required') return 4;
  return 0;
}

function patternEvidenceWeight(pattern: DynamicWorkflowArchitecturePattern): number {
  switch (pattern) {
    case 'supervisor':
      return 5;
    case 'fan_out_fan_in':
    case 'hierarchical_delegation':
      return 4;
    case 'expert_pool':
    case 'generator_validator':
      return 3;
    case 'pipeline':
    default:
      return 1;
  }
}

function aggregateNestedPatterns(input: {
  readonly selected: DynamicWorkflowPhaseRequirementPlanningEvidence;
  readonly phaseRequirements: readonly DynamicWorkflowPhaseRequirementPlanningEvidence[];
}): readonly DynamicWorkflowArchitecturePattern[] {
  const patterns = [
    ...input.selected.nestedPatterns,
    ...input.phaseRequirements
      .map(requirement => requirement.primaryPattern)
      .filter(pattern => pattern !== input.selected.primaryPattern),
    ...input.phaseRequirements.flatMap(requirement => requirement.nestedPatterns),
  ];
  return uniqueArchitecturePatterns(patterns);
}

function tradeoffForPattern(
  pattern: DynamicWorkflowArchitecturePattern,
): DynamicWorkflowArchitectureTradeoffSnapshot {
  switch (pattern) {
    case 'fan_out_fan_in':
      return {
        quality: 'independent reviewer evidence before synthesis',
        speed: 'parallel review may reduce elapsed time when outputs are independent',
        token: 'higher token cost capped by parallelism limit',
      };
    case 'expert_pool':
      return {
        quality: 'specialist role coverage improves phase-specific output quality',
        speed: 'bounded expert selection avoids broad sequential review',
        token: 'token use scales with selected specialist roles',
      };
    case 'generator_validator':
      return {
        quality: 'independent validation protects generated artifacts',
        speed: 'validation adds a review step before acceptance',
        token: 'revision cost is bounded by validation guardrails',
      };
    case 'supervisor':
      return {
        quality: 'supervised decomposition can improve multi-worker coverage',
        speed: 'worker execution is planning-only until lifecycle hardening is accepted',
        token: 'requires worker cap and synthesis budget before runtime use',
      };
    case 'hierarchical_delegation':
      return {
        quality: 'lead and area ownership preserve layered evidence',
        speed: 'area work can proceed independently after boundary assignment',
        token: 'summary handoffs bound parent synthesis cost',
      };
    case 'pipeline':
    default:
      return {
        quality: 'ordered handoff preserves dependency correctness',
        speed: 'sequential flow avoids synthesis overhead',
        token: 'lowest token cost because parallel reviewers are not spawned',
      };
  }
}

function tokenBudgetClassForPattern(
  pattern: DynamicWorkflowArchitecturePattern,
): DynamicWorkflowArchitectureTokenBudgetClass {
  switch (pattern) {
    case 'pipeline':
      return 'low';
    case 'fan_out_fan_in':
    case 'expert_pool':
    case 'generator_validator':
    case 'hierarchical_delegation':
      return 'medium';
    case 'supervisor':
    default:
      return 'high';
  }
}

function parallelismLimitForPattern(input: {
  readonly pattern: DynamicWorkflowArchitecturePattern;
  readonly roleCount: number;
  readonly spawnBudget: DynamicWorkflowSpawnBudget;
}): number {
  switch (input.pattern) {
    case 'fan_out_fan_in':
    case 'expert_pool':
    case 'hierarchical_delegation':
      return input.spawnBudget.parallelismForNodeCount(Math.max(2, input.roleCount));
    case 'supervisor':
      return input.spawnBudget.parallelismForNodeCount(Math.max(1, input.roleCount));
    case 'generator_validator':
    case 'pipeline':
    default:
      return 1;
  }
}

function aggregationRuleForPattern(pattern: DynamicWorkflowArchitecturePattern): string {
  switch (pattern) {
    case 'fan_out_fan_in':
      return 'synthesize independent reviewer outputs through one owner before workflow acceptance';
    case 'expert_pool':
      return 'merge specialist outputs by role contract and escalate uncovered roles';
    case 'generator_validator':
      return 'accept generated output only after independent validation passes';
    case 'supervisor':
      return 'supervisor synthesis is planning-only unless lifecycle hardening is accepted';
    case 'hierarchical_delegation':
      return 'area leads summarize evidence to the parent synthesis owner';
    case 'pipeline':
    default:
      return 'ordered handoff; each step consumes the previous output';
  }
}

function conflictRuleForPattern(pattern: DynamicWorkflowArchitecturePattern): string {
  switch (pattern) {
    case 'fan_out_fan_in':
      return 'synthesis owner resolves reviewer disagreements before workflow acceptance';
    case 'expert_pool':
      return 'role contract conflicts escalate to the phase synthesis owner';
    case 'generator_validator':
      return 'validator findings block generated output until accepted or deferred';
    case 'supervisor':
      return 'supervisor conflicts stay planning-only until lifecycle hardening accepts runtime delegation';
    case 'hierarchical_delegation':
      return 'parent synthesis owner resolves area-lead disagreements';
    case 'pipeline':
    default:
      return 'later step cannot override an earlier handoff without explicit revision';
  }
}

function synthesisOwnerForPattern(pattern: DynamicWorkflowArchitecturePattern): string {
  switch (pattern) {
    case 'fan_out_fan_in':
      return 'phase_synthesis_owner';
    case 'expert_pool':
      return 'role_contract_synthesis_owner';
    case 'generator_validator':
      return 'independent_validator_owner';
    case 'supervisor':
      return 'supervisor_planning_owner';
    case 'hierarchical_delegation':
      return 'parent_synthesis_owner';
    case 'pipeline':
    default:
      return 'ordered_handoff_owner';
  }
}

function workflowGenerationDecisionForPattern(
  pattern: DynamicWorkflowArchitecturePattern,
): string {
  switch (pattern) {
    case 'fan_out_fan_in':
      return 'generate bounded parallel reviewer steps followed by one synthesis step';
    case 'expert_pool':
      return 'generate role-specific expert evidence steps and one owner synthesis step';
    case 'generator_validator':
      return 'generate artifact production and independent validation steps';
    case 'supervisor':
      return 'generate planning-only delegated worker topology with lifecycle gate closed';
    case 'hierarchical_delegation':
      return 'generate area-lead steps with parent synthesis and escalation';
    case 'pipeline':
    default:
      return 'generate sequential handoff steps with explicit dependency order';
  }
}

function guardrailsForPattern(input: {
  readonly pattern: DynamicWorkflowArchitecturePattern;
  readonly evidenceCount: number;
}): readonly string[] {
  const guardrails = [
    'evidence_laundering_guardrail',
    'changed_artifact_and_validation_required',
  ];
  if (input.pattern !== 'pipeline' || input.evidenceCount > 0) {
    guardrails.push('aggregation_rule_required');
  }
  if (
    input.pattern === 'fan_out_fan_in'
    || input.pattern === 'expert_pool'
    || input.pattern === 'hierarchical_delegation'
  ) {
    guardrails.push('parallelism_cap_required');
  }
  if (input.pattern === 'generator_validator') {
    guardrails.push('independent_validator_required');
  }
  if (input.pattern === 'supervisor') {
    guardrails.push('lifecycle_hardening_required_before_runtime_supervision');
  }
  return guardrails;
}

const LOOP_ARCHITECTURE_SKILL_IDS = [
  'loop-operation',
  'loop-plan-generation',
  'loop-skill-improvement',
  'skill-extraction',
] as const;

type LoopArchitectureSkillId = typeof LOOP_ARCHITECTURE_SKILL_IDS[number];

function selectedLoopArchitectureSkillIds(
  skillRefs: readonly DynamicWorkflowArtifactSkillRef[],
): readonly LoopArchitectureSkillId[] {
  const selected = new Set<LoopArchitectureSkillId>();
  for (const skillRef of skillRefs) {
    for (const skillId of LOOP_ARCHITECTURE_SKILL_IDS) {
      if (skillRefMatchesLoopArchitectureSkill(skillRef, skillId)) {
        selected.add(skillId);
      }
    }
  }
  return LOOP_ARCHITECTURE_SKILL_IDS.filter(skillId => selected.has(skillId));
}

function skillRefMatchesLoopArchitectureSkill(
  skillRef: DynamicWorkflowArtifactSkillRef,
  skillId: LoopArchitectureSkillId,
): boolean {
  return [
    skillRef.name,
    skillRef.packageRef,
    skillRef.standard,
    skillRef.descriptorPath,
    skillRef.source,
    skillRef.path,
  ].some(value => skillRefFieldMatchesLoopArchitectureSkill(value, skillId));
}

function skillRefFieldMatchesLoopArchitectureSkill(
  value: string | undefined,
  skillId: LoopArchitectureSkillId,
): boolean {
  if (!value) return false;
  const normalized = value.replaceAll('\\', '/');
  return normalized === skillId
    || normalized.endsWith(`/${skillId}`)
    || normalized.includes(`/loop-architecture/skill/${skillId}`)
    || normalized.includes(`/loop-architecture/skill/${skillId}/`)
    || normalized.includes(`resources/artifacts/loop-architecture/skill/${skillId}`);
}

function roleHintForLoopArchitectureSkill(
  skillId: LoopArchitectureSkillId,
): DynamicWorkflowSkillPackagePlanningRole {
  switch (skillId) {
    case 'loop-operation':
      return 'loop_operation';
    case 'loop-plan-generation':
      return 'loop_plan_generation';
    case 'loop-skill-improvement':
      return 'loop_skill_improvement';
    case 'skill-extraction':
    default:
      return 'skill_extraction';
  }
}

function validationDepthForSkillPackagePlanning(
  roles: readonly DynamicWorkflowSkillPackagePlanningRole[],
): DynamicWorkflowSkillPackageValidationDepth {
  return roles.includes('loop_skill_improvement') || roles.includes('skill_extraction')
    ? 'expanded'
    : 'standard';
}

function cloneDynamicWorkflowNode(node: DynamicWorkflowNode): DynamicWorkflowNode {
  return {
    ...node,
    requiredContextKinds: [...node.requiredContextKinds],
  };
}

function uniqueArchitecturePatterns(
  patterns: readonly DynamicWorkflowArchitecturePattern[],
): readonly DynamicWorkflowArchitecturePattern[] {
  return [...new Set(patterns)];
}

function cloneArchitectureSelection(
  selection: DynamicWorkflowArchitectureSelectionSnapshot,
): DynamicWorkflowArchitectureSelectionSnapshot {
  return {
    ...selection,
    phaseRequirementIds: [...selection.phaseRequirementIds],
    nestedPatterns: [...selection.nestedPatterns],
    qualitySpeedTokenTradeoff: { ...selection.qualitySpeedTokenTradeoff },
    antiPatternGuardrails: [...selection.antiPatternGuardrails],
  };
}

function cloneSkillPackagePlanningDecision(
  decision: DynamicWorkflowSkillPackagePlanningDecisionSnapshot,
): DynamicWorkflowSkillPackagePlanningDecisionSnapshot {
  return {
    ...decision,
    selectedSkillIds: [...decision.selectedSkillIds],
    planningRoleHints: [...decision.planningRoleHints],
  };
}
