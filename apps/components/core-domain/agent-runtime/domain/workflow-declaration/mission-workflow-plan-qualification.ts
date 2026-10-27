import type {
  AgentEntryItem,
  GoalSummaryItem,
  HarnessContextItem,
  WorkflowAgentArchitectureRelationKind,
  WorkflowCoordinationPatternId,
  WorkflowPatternId,
  WorkflowPlan,
  WorkflowTopologyRequirement,
} from './mission-workflow-plan.js';

const AGGREGATION_OWNER_ID = 'mission-orchestrator';

const PATTERN_CONTRACTS: Readonly<
  Record<
    WorkflowPatternId,
    {
      readonly coordinationPolicyRef: string;
      readonly coordinationPattern: WorkflowCoordinationPatternId;
      readonly topologyRequirement: WorkflowTopologyRequirement;
      readonly activationEvidence: readonly string[];
    }
  >
> = {
  pipeline: {
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json',
    coordinationPattern: 'ordered_handoff',
    topologyRequirement: 'architecture_only',
    activationEvidence: ['ordered_dependency', 'exact_output_contract', 'single_aggregation_owner'],
  },
  fan_out_fan_in: {
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/independent-fan-in/coordination-policy.json',
    coordinationPattern: 'independent_fan_in',
    topologyRequirement: 'architecture_only',
    activationEvidence: [
      'multiple_independent',
      'partitionable_context',
      'declared_aggregation_owner',
    ],
  },
  expert_pool: {
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/capability-route-selection/coordination-policy.json',
    coordinationPattern: 'capability_route_selection',
    topologyRequirement: 'architecture_only',
    activationEvidence: [
      'specialized_capability_required',
      'qualified_candidates_available',
      'decision_owner_retained',
    ],
  },
  generator_validator: {
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json',
    coordinationPattern: 'bounded_revision',
    topologyRequirement: 'architecture_only',
    activationEvidence: ['separable_validation', 'frozen_criteria', 'bounded_revision'],
  },
  supervisor: {
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/adaptive-supervision/coordination-policy.json',
    coordinationPattern: 'adaptive_supervision',
    topologyRequirement: 'architecture_and_swarm',
    activationEvidence: [
      'dynamic_contribution_shape',
      'qualified_member_bounds',
      'supervision_owner',
    ],
  },
  hierarchical_delegation: {
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/hierarchical-synthesis/coordination-policy.json',
    coordinationPattern: 'hierarchical_synthesis',
    topologyRequirement: 'architecture_and_swarm',
    activationEvidence: [
      'multi_level_ownership',
      'bounded_delegation',
      'per_level_aggregation_owner',
    ],
  },
};

export interface MissionWorkflowPlanQualificationInput {
  readonly plan: WorkflowPlan;
  readonly goals: readonly GoalSummaryItem[];
  readonly teamAgentEntries: readonly AgentEntryItem[];
  readonly harnessContext: HarnessContextItem;
}

export interface MissionWorkflowPlanQualification {
  readonly status: 'qualified' | 'unqualified';
  readonly observedEvidence: readonly string[];
  readonly missingEvidence: readonly string[];
  readonly findings: readonly string[];
  readonly aggregationOwnerAgentId: string;
}

export function qualifyMissionWorkflowPlan(
  input: MissionWorkflowPlanQualificationInput,
): MissionWorkflowPlanQualification {
  const findings: string[] = [];
  const observedEvidence = observeEvidence(input);
  const decision = input.plan.workflowPatternDecision;
  if (!decision) {
    return {
      status: 'unqualified',
      observedEvidence: [...observedEvidence].sort(),
      missingEvidence: ['workflow_pattern_decision'],
      findings: ['workflow_pattern_decision_missing'],
      aggregationOwnerAgentId: AGGREGATION_OWNER_ID,
    };
  }

  const contract = PATTERN_CONTRACTS[decision.workflowPattern];
  if (decision.coordinationPolicyRef !== contract.coordinationPolicyRef) {
    findings.push('coordination_policy_mismatch');
  }
  if (decision.topologyRequirement !== contract.topologyRequirement) {
    findings.push('topology_requirement_mismatch');
  }
  if (decision.aggregationOwnerAgentId !== AGGREGATION_OWNER_ID) {
    findings.push('aggregation_owner_mismatch');
  }

  qualifyTopologyProposal(input, contract, findings);

  const goalIds = input.goals.map(goal => goal.goalId);
  const stepGoalIds = input.plan.steps.map(step => step.goalId);
  if (
    stepGoalIds.length !== goalIds.length ||
    new Set(stepGoalIds).size !== stepGoalIds.length ||
    goalIds.some(goalId => !stepGoalIds.includes(goalId))
  ) {
    findings.push('goal_coverage_mismatch');
  }

  const goalById = new Map(input.goals.map(goal => [goal.goalId, goal]));
  for (const step of input.plan.steps) {
    const goal = goalById.get(step.goalId);
    if (!goal) continue;
    const declaredAgent = input.teamAgentEntries.find(entry => entry.agent.id === step.agentId);
    const roleIsAdmitted =
      declaredAgent?.agent.scope.includes(step.agentRole) ||
      (!declaredAgent &&
        step.agentId === dynamicAgentId(step.agentRole, step.goalId) &&
        (goal.suggestedAgentKinds.length === 0 ||
          goal.suggestedAgentKinds.includes(step.agentRole)));
    if (!roleIsAdmitted) findings.push(`agent_role_not_admitted:${step.goalId}`);
    for (const parallelGoalId of step.parallelWith) {
      const parallelStep = input.plan.steps.find(candidate => candidate.goalId === parallelGoalId);
      if (!parallelStep) {
        findings.push(`unknown_parallel_goal:${step.goalId}:${parallelGoalId}`);
        continue;
      }
      if (effectClaimsConflict(goal, step, goalById.get(parallelGoalId), parallelStep)) {
        findings.push(`parallel_effect_conflict:${step.goalId}:${parallelGoalId}`);
      }
    }
  }

  const missingEvidence = contract.activationEvidence.filter(
    evidence => !observedEvidence.has(evidence) || !decision.activationEvidence.includes(evidence),
  );
  return {
    status: findings.length === 0 && missingEvidence.length === 0 ? 'qualified' : 'unqualified',
    observedEvidence: [...observedEvidence].sort(),
    missingEvidence,
    findings,
    aggregationOwnerAgentId: AGGREGATION_OWNER_ID,
  };
}

function qualifyTopologyProposal(
  input: MissionWorkflowPlanQualificationInput,
  contract: (typeof PATTERN_CONTRACTS)[WorkflowPatternId],
  findings: string[],
): void {
  const proposal = input.plan.agentTopologyProposal;
  if (!proposal) {
    if (input.plan.source === 'llm') findings.push('agent_topology_proposal_missing');
    return;
  }

  const architecture = proposal.architectureCandidate;
  const stepAgentIds = unique(input.plan.steps.map(step => step.agentId));
  const expectedArchitectureAgentIds = unique([AGGREGATION_OWNER_ID, ...stepAgentIds]);
  const expectedRoleIds = unique([
    AGGREGATION_OWNER_ID,
    ...input.plan.steps.map(step => step.agentRole),
  ]);
  if (architecture.candidateId !== `mission-architecture:${input.plan.missionId}`) {
    findings.push('architecture_candidate_id_mismatch');
  }
  if (architecture.kind !== 'run_private_candidate' || architecture.patternBinding !== 'primary') {
    findings.push('architecture_candidate_boundary_mismatch');
  }
  if (architecture.aggregationOwnerAgentId !== AGGREGATION_OWNER_ID) {
    findings.push('architecture_aggregation_owner_mismatch');
  }
  if (!sameUniqueValues(architecture.agentIds, expectedArchitectureAgentIds)) {
    findings.push('architecture_agent_coverage_mismatch');
  }
  if (!sameUniqueValues(architecture.roleIds, expectedRoleIds)) {
    findings.push('architecture_role_coverage_mismatch');
  }
  const knownArchitectureAgentIds = new Set(expectedArchitectureAgentIds);
  const relationKeys = architecture.relations.map(
    relation => `${relation.fromAgentId}:${relation.toAgentId}:${relation.kind}`,
  );
  const allowedRelationKinds = relationKindsFor(
    input.plan.workflowPatternDecision?.workflowPattern ?? 'pipeline',
  );
  if (
    relationKeys.length !== new Set(relationKeys).size ||
    architecture.relations.some(
      relation =>
        relation.fromAgentId === relation.toAgentId ||
        !knownArchitectureAgentIds.has(relation.fromAgentId) ||
        !knownArchitectureAgentIds.has(relation.toAgentId) ||
        !allowedRelationKinds.has(relation.kind),
    )
  ) {
    findings.push('architecture_relation_invalid');
  }
  const uncoveredMembers = stepAgentIds.filter(
    agentId =>
      !architecture.relations.some(
        relation => relation.fromAgentId === agentId || relation.toAgentId === agentId,
      ),
  );
  if (uncoveredMembers.length > 0) findings.push('architecture_relation_coverage_mismatch');

  const swarm = proposal.swarmCandidate;
  if (contract.topologyRequirement === 'architecture_only') {
    if (swarm !== null) findings.push('unexpected_swarm_candidate');
  } else if (!swarm) {
    findings.push('swarm_candidate_missing');
  } else {
    if (swarm.candidateId !== `mission-swarm:${input.plan.missionId}`) {
      findings.push('swarm_candidate_id_mismatch');
    }
    if (
      swarm.kind !== 'run_private_candidate' ||
      swarm.coordinationPattern !== contract.coordinationPattern
    ) {
      findings.push('swarm_coordination_pattern_mismatch');
    }
    const expectedSelectionMode =
      input.plan.workflowPatternDecision?.workflowPattern === 'supervisor'
        ? 'bounded_dynamic'
        : 'static';
    if (swarm.selectionMode !== expectedSelectionMode) {
      findings.push('swarm_selection_mode_mismatch');
    }
    if (swarm.scheduling !== 'bounded_parallel') {
      findings.push('swarm_scheduling_mismatch');
    }
    if (swarm.decisionOwnerAgentId !== AGGREGATION_OWNER_ID) {
      findings.push('swarm_decision_owner_mismatch');
    }
    if (!sameUniqueValues(swarm.memberAgentIds, stepAgentIds)) {
      findings.push('swarm_member_coverage_mismatch');
    }
    const maximumConcurrency = Math.min(4, Math.max(1, stepAgentIds.length));
    if (
      !Number.isInteger(swarm.maximumConcurrency) ||
      swarm.maximumConcurrency < 1 ||
      swarm.maximumConcurrency > maximumConcurrency
    ) {
      findings.push('swarm_concurrency_out_of_bounds');
    }
  }

  qualifyDynamicAgentBlueprints(input, findings);
}

function relationKindsFor(
  pattern: WorkflowPatternId,
): ReadonlySet<WorkflowAgentArchitectureRelationKind> {
  if (pattern === 'expert_pool') return new Set<WorkflowAgentArchitectureRelationKind>(['advice']);
  if (pattern === 'generator_validator')
    return new Set<WorkflowAgentArchitectureRelationKind>(['validation', 'handoff']);
  if (pattern === 'supervisor')
    return new Set<WorkflowAgentArchitectureRelationKind>(['dispatch', 'handoff']);
  if (pattern === 'hierarchical_delegation')
    return new Set<WorkflowAgentArchitectureRelationKind>(['delegation', 'handoff']);
  return new Set<WorkflowAgentArchitectureRelationKind>(['handoff']);
}

function qualifyDynamicAgentBlueprints(
  input: MissionWorkflowPlanQualificationInput,
  findings: string[],
): void {
  const proposal = input.plan.agentTopologyProposal;
  if (!proposal) return;
  const declaredAgentIds = new Set(input.teamAgentEntries.map(entry => entry.agent.id));
  const dynamicSteps = input.plan.steps.filter(step => !declaredAgentIds.has(step.agentId));
  const blueprintIds = proposal.dynamicAgentBlueprints.map(blueprint => blueprint.agentId);
  if (!sameUniqueValues(blueprintIds, unique(dynamicSteps.map(step => step.agentId)))) {
    findings.push('dynamic_agent_blueprint_coverage_mismatch');
  }

  const stepByAgentId = new Map(dynamicSteps.map(step => [step.agentId, step]));
  const stepByGoalId = new Map(input.plan.steps.map(step => [step.goalId, step]));
  const goalById = new Map(input.goals.map(goal => [goal.goalId, goal]));
  for (const blueprint of proposal.dynamicAgentBlueprints) {
    const step = stepByAgentId.get(blueprint.agentId);
    if (!step) continue;
    if (
      blueprint.agentId !== dynamicAgentId(step.agentRole, step.goalId) ||
      blueprint.role !== step.agentRole ||
      blueprint.goalIds.length !== 1 ||
      blueprint.goalIds[0] !== step.goalId
    ) {
      findings.push(`dynamic_agent_blueprint_binding_mismatch:${blueprint.agentId}`);
    }
    const expectedDependencies = unique(
      (goalById.get(step.goalId)?.dependsOn ?? []).flatMap(goalId => {
        const dependencyStep = stepByGoalId.get(goalId);
        return dependencyStep ? [dependencyStep.agentId] : [];
      }),
    );
    if (!sameUniqueValues(blueprint.dependsOnAgentIds, expectedDependencies)) {
      findings.push(`dynamic_agent_dependency_mismatch:${blueprint.agentId}`);
    }
    if (
      !blueprint.responsibility.trim() ||
      !blueprint.expectedContribution.trim() ||
      !blueprint.validationResponsibility.trim()
    ) {
      findings.push(`dynamic_agent_contract_incomplete:${blueprint.agentId}`);
    }
  }
}

function dynamicAgentId(role: string, goalId: string): string {
  return `mission-${role}-${goalId}`;
}

function unique(values: readonly string[]): readonly string[] {
  return [...new Set(values)];
}

function sameUniqueValues(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === new Set(left).size &&
    right.length === new Set(right).size &&
    left.length === right.length &&
    [...left].sort().every((value, index) => value === [...right].sort()[index])
  );
}

function observeEvidence(input: MissionWorkflowPlanQualificationInput): Set<string> {
  const evidence = new Set<string>();
  const plan = input.plan;
  const owner = plan.workflowPatternDecision?.aggregationOwnerAgentId;
  if (owner === AGGREGATION_OWNER_ID) {
    evidence.add('single_aggregation_owner');
    evidence.add('declared_aggregation_owner');
    evidence.add('decision_owner_retained');
    evidence.add('supervision_owner');
  }

  if (
    input.goals.every(goal =>
      Boolean(goal.deliverable && goal.completionCriteria && goal.validation),
    )
  ) {
    evidence.add('exact_output_contract');
    evidence.add('frozen_criteria');
  }

  const ordered = plan.steps.every(
    (step, index) =>
      index === 0 ||
      (step.trigger === 'upstream_complete' &&
        !step.parallelWith.includes(plan.steps[index - 1]!.goalId)),
  );
  if (ordered) evidence.add('ordered_dependency');

  const parallelPairs = plan.steps.flatMap((step, index) =>
    plan.steps
      .slice(index + 1)
      .flatMap(candidate =>
        step.parallelWith.includes(candidate.goalId) && candidate.parallelWith.includes(step.goalId)
          ? [[step, candidate] as const]
          : [],
      ),
  );
  if (parallelPairs.length > 0) evidence.add('multiple_independent');
  const goalById = new Map(input.goals.map(goal => [goal.goalId, goal]));
  if (
    parallelPairs.length > 0 &&
    parallelPairs.every(
      ([left, right]) =>
        !effectClaimsConflict(goalById.get(left.goalId), left, goalById.get(right.goalId), right),
    )
  ) {
    evidence.add('partitionable_context');
  }

  const validators = plan.steps.filter(step => step.agentRole === 'review');
  const generators = plan.steps.filter(step => step.agentRole !== 'review');
  if (
    validators.length > 0 &&
    generators.length > 0 &&
    validators.every(validator =>
      generators.every(generator => validator.agentId !== generator.agentId),
    )
  ) {
    evidence.add('separable_validation');
  }
  if (
    validators.length > 0 &&
    input.harnessContext.harnessFlows.some(flow => flow.limits.maxCoordination > 0)
  ) {
    evidence.add('bounded_revision');
  }

  const declaredSteps = plan.steps.filter(step =>
    input.teamAgentEntries.some(
      entry => entry.agent.id === step.agentId && entry.agent.scope.includes(step.agentRole),
    ),
  );
  if (new Set(plan.steps.map(step => step.agentRole)).size > 1) {
    evidence.add('specialized_capability_required');
  }
  if (declaredSteps.length === plan.steps.length && plan.steps.length > 0) {
    evidence.add('qualified_candidates_available');
  }

  const declaredAgentIds = new Set(input.teamAgentEntries.map(entry => entry.agent.id));
  const dynamicSteps = plan.steps.filter(step => !declaredAgentIds.has(step.agentId));
  if (dynamicSteps.length > 0) evidence.add('dynamic_contribution_shape');
  if (
    plan.steps.length <= input.goals.length &&
    input.harnessContext.harnessFlows.every(flow => flow.limits.maxCoordination >= 0)
  ) {
    evidence.add('qualified_member_bounds');
    evidence.add('bounded_delegation');
  }

  const levels = dependencyLevels(input.goals);
  if (Math.max(0, ...levels.values()) >= 2) evidence.add('multi_level_ownership');
  const intermediateOwnerIds = plan.steps
    .filter(step => {
      const level = levels.get(step.goalId) ?? 0;
      return level > 0 && level < Math.max(0, ...levels.values());
    })
    .map(step => step.agentId);
  if (
    intermediateOwnerIds.length > 0 &&
    new Set(intermediateOwnerIds).size === intermediateOwnerIds.length
  ) {
    evidence.add('per_level_aggregation_owner');
  }
  return evidence;
}

function dependencyLevels(goals: readonly GoalSummaryItem[]): Map<string, number> {
  const byId = new Map(goals.map(goal => [goal.goalId, goal]));
  const levels = new Map<string, number>();
  const visit = (goalId: string, visiting = new Set<string>()): number => {
    if (levels.has(goalId)) return levels.get(goalId)!;
    if (visiting.has(goalId)) return 0;
    const goal = byId.get(goalId);
    if (!goal || !goal.dependsOn?.length) return 0;
    const next = new Set(visiting).add(goalId);
    const level = 1 + Math.max(...goal.dependsOn.map(id => visit(id, next)));
    levels.set(goalId, level);
    return level;
  };
  for (const goal of goals) levels.set(goal.goalId, visit(goal.goalId));
  return levels;
}

function effectClaimsConflict(
  leftGoal: GoalSummaryItem | undefined,
  leftStep: WorkflowPlan['steps'][number],
  rightGoal: GoalSummaryItem | undefined,
  rightStep: WorkflowPlan['steps'][number],
): boolean {
  if (!leftGoal || !rightGoal) return true;
  const leftClaims = [
    ...(leftGoal.effectClaims ?? []),
    { resource: `agent:${leftStep.agentId}`, mode: 'exclusive' as const },
    { resource: `work-area:${leftStep.agentRole}`, mode: 'write' as const },
  ];
  const rightClaims = [
    ...(rightGoal.effectClaims ?? []),
    { resource: `agent:${rightStep.agentId}`, mode: 'exclusive' as const },
    { resource: `work-area:${rightStep.agentRole}`, mode: 'write' as const },
  ];
  return leftClaims.some(left =>
    rightClaims.some(
      right => left.resource === right.resource && (left.mode !== 'read' || right.mode !== 'read'),
    ),
  );
}
