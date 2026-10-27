import type { MergedWorkflowStep } from '@collab/app-admin';
import type { WorkspaceMissionSnapshotDto } from '@collab/app-board';
import type { WorkflowPatternId, WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type { ChatContextRefDto } from '@/lib/chat-client/chat-session-contract';
import { loopArchitecturePatternVisual } from './loop-architecture-visual-language';

export const MISSION_GOAL_EXECUTION_SCHEMA = 'collab.mission-goal-execution.v1' as const;
export const MISSION_REFERENCE_SCHEMA = 'collab.mission-context.v1' as const;

export const MISSION_EXECUTION_CONTROL_REFS = {
  composition:
    'artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json',
  topologySelection:
    'artifacts/loop-architecture/components/agent-execution-topology-selection/component.json',
  coordination:
    'artifacts/loop-architecture/components/agent-architecture-coordination/component.json',
} as const;

export type MissionExecutionWorkflowPattern = WorkflowPatternId;

export interface MissionExecutionTopologyProjection {
  readonly source: 'loop_architecture_runtime_projection';
  readonly state: 'candidate';
  readonly mode: 'single_task' | 'orchestration';
  readonly workflowPattern: MissionExecutionWorkflowPattern;
  readonly workflowPatternRef: string;
  readonly coordinationPolicyRef: string;
  readonly topologyRequirement: 'architecture_only' | 'architecture_and_swarm';
  readonly aggregationOwnerAgentId: string;
  readonly decision: {
    readonly status: 'ai_qualified_candidate' | 'qualified_candidate' | 'candidate_projection';
    readonly source: WorkflowPlan['source'] | 'unavailable';
    readonly rationale: string;
    readonly confidence?: number;
    readonly evidence: readonly string[];
    readonly qualification: 'qualified' | 'unqualified';
    readonly missingEvidence: readonly string[];
  };
  readonly controlRefs: typeof MISSION_EXECUTION_CONTROL_REFS;
  readonly frameworkProjection: {
    readonly framework: 'mastra';
    readonly version: '1.79.0';
    readonly surface: 'workflow' | 'supervisor_agent';
    readonly support: 'runtime_adapter_available' | 'projection_only';
    readonly primitives: readonly string[];
    readonly rationale: string;
  };
  readonly architecture: {
    readonly id: string;
    readonly kind: 'run_private_dynamic';
    readonly label: string;
    readonly proposalSource: 'ai' | 'derived';
    readonly patternBinding: 'primary' | 'nested';
    readonly rationale: string;
    readonly roleIds: readonly string[];
    readonly agentIds: readonly string[];
    readonly relations: readonly {
      readonly fromAgentId: string;
      readonly toAgentId: string;
      readonly kind: 'handoff' | 'advice' | 'validation' | 'dispatch' | 'delegation';
    }[];
  };
  readonly swarm: {
    readonly id: string;
    readonly kind: 'run_private_dynamic';
    readonly label: string;
    readonly proposalSource: 'ai' | 'derived';
    readonly selectionMode: 'bounded_dynamic' | 'static';
    readonly coordinationPattern:
      | 'ordered_handoff'
      | 'independent_fan_in'
      | 'capability_route_selection'
      | 'bounded_revision'
      | 'adaptive_supervision'
      | 'hierarchical_synthesis';
    readonly scheduling: 'dependency_ordered' | 'bounded_parallel';
    readonly maximumConcurrency: number;
    readonly decisionOwnerAgentId: string;
    readonly rationale: string;
    readonly memberGoalIds: readonly string[];
    readonly memberAgentIds: readonly string[];
  } | null;
  readonly dynamicAgentBlueprints: readonly {
    readonly agentId: string;
    readonly role: string;
    readonly goalIds: readonly string[];
    readonly responsibility: string;
    readonly expectedContribution: string;
    readonly validationResponsibility: string;
    readonly dependsOnAgentIds: readonly string[];
  }[];
}

export interface MissionGoalExecutionDocument {
  readonly schema: typeof MISSION_GOAL_EXECUTION_SCHEMA;
  readonly mission: {
    readonly id: string;
    readonly title: string;
    readonly detail: WorkspaceMissionSnapshotDto['detail'];
  };
  readonly topology: MissionExecutionTopologyProjection;
  readonly goals: readonly MissionGoalExecutionDocumentGoal[];
}

export interface MissionGoalExecutionDocumentGoal {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly status: string;
  readonly settled: boolean;
  readonly detail: WorkspaceMissionSnapshotDto['goals'][number]['detail'];
  readonly agent: {
    readonly id: string;
    readonly role: string;
    readonly instructions: string;
    readonly providerId?: string;
    readonly model?: string;
  };
  readonly dependsOn: readonly string[];
  readonly effectClaims: readonly {
    readonly resource: string;
    readonly mode: 'write' | 'exclusive';
  }[];
  readonly requiresApproval: boolean;
  readonly validationStatus: 'approved' | 'approval_required' | 'blocked';
}

export interface MissionChatReferenceDocument {
  readonly schema: typeof MISSION_REFERENCE_SCHEMA;
  readonly mission: {
    readonly id: string;
    readonly title: string;
    readonly status: WorkspaceMissionSnapshotDto['status'];
    readonly detail: WorkspaceMissionSnapshotDto['detail'];
  };
  readonly goals: readonly {
    readonly id: string;
    readonly title: string;
    readonly category: string;
    readonly order: number;
    readonly status: string;
    readonly progress: number;
    readonly detail: WorkspaceMissionSnapshotDto['goals'][number]['detail'];
    readonly suggestedAgentKinds: readonly string[];
  }[];
}

export function createMissionGoalExecutionDocument(
  mission: WorkspaceMissionSnapshotDto | undefined,
  workflowSteps: readonly MergedWorkflowStep[],
  workflowPlan?: WorkflowPlan | null,
): MissionGoalExecutionDocument | undefined {
  if (
    !mission ||
    !workflowPlan ||
    workflowPlan.source !== 'llm' ||
    workflowPlan.missionId !== mission.id ||
    !workflowPlan.workflowPatternDecision ||
    !workflowPlan.agentTopologyProposal
  )
    return undefined;
  if (
    workflowPlan.workflowPatternDecision.topologyRequirement === 'architecture_only'
      ? workflowPlan.agentTopologyProposal.swarmCandidate !== null
      : workflowPlan.agentTopologyProposal.swarmCandidate === null
  )
    return undefined;
  const orderedGoals = [...mission.goals].sort((left, right) => left.order - right.order);
  const stepsByGoalId = new Map(workflowSteps.map(step => [step.goalId, step]));
  const goals: MissionGoalExecutionDocumentGoal[] = orderedGoals.map((goal, index) => {
    const step = stepsByGoalId.get(goal.id);
    const parallelWith = new Set(step?.parallelWith ?? []);
    const dependsOn = orderedGoals
      .slice(0, index)
      .map(candidate => candidate.id)
      .filter(goalId => !parallelWith.has(goalId));
    const agentId = step?.agentId ?? `unresolved-agent-${goal.id}`;
    const agentRole = step?.agentRole ?? goal.suggestedAgentKinds[0] ?? 'plan';
    const settled = goal.status === 'fulfilled';
    return {
      id: goal.id,
      title: goal.title,
      category: goal.category ?? '기타',
      status: goal.status,
      settled,
      detail: goal.detail,
      agent: {
        id: agentId,
        role: agentRole,
        instructions: step?.systemPrompt ?? '',
        providerId: step?.provider,
        model: step?.model,
      },
      dependsOn,
      effectClaims: [
        { resource: `agent:${agentId}`, mode: 'exclusive' as const },
        { resource: `work-area:${agentRole}`, mode: 'write' as const },
      ],
      requiresApproval: settled ? false : (step?.requiresApproval ?? false),
      validationStatus: settled
        ? ('approved' as const)
        : (step?.validationStatus ?? ('blocked' as const)),
    };
  });
  const executableGoals = goals.filter(goal => !goal.settled);
  const patternDecision = workflowPlan.workflowPatternDecision;
  const topologyProposal = workflowPlan.agentTopologyProposal;
  const aggregationOwnerAgentId =
    patternDecision.aggregationOwnerAgentId?.trim() || 'mission-orchestrator';
  const observedEvidence = observeTopologyEvidence(
    executableGoals,
    workflowSteps,
    aggregationOwnerAgentId,
  );
  const workflowPattern: MissionExecutionWorkflowPattern = patternDecision.workflowPattern;
  const topologyRequirement = patternDecision.topologyRequirement;
  const patternVisual = loopArchitecturePatternVisual(workflowPattern);
  const missingEvidence = patternVisual.activationEvidence.filter(
    evidence => !observedEvidence.has(evidence),
  );
  const qualification = missingEvidence.length === 0 ? 'qualified' : 'unqualified';
  const decisionStatus =
    qualification === 'qualified'
      ? ('ai_qualified_candidate' as const)
      : ('candidate_projection' as const);
  const planEvidence = workflowPlan.steps.map(step => step.reasoning.trim()).filter(Boolean);
  const contributionEvidence = executableGoals.map(
    goal => `${goal.agent.id} (${goal.agent.role}) → ${goal.title}`,
  );

  return {
    schema: MISSION_GOAL_EXECUTION_SCHEMA,
    mission: {
      id: mission.id,
      title: mission.title,
      detail: mission.detail,
    },
    topology: {
      source: 'loop_architecture_runtime_projection',
      state: 'candidate',
      mode: topologyRequirement === 'architecture_and_swarm' ? 'orchestration' : 'single_task',
      workflowPattern,
      workflowPatternRef: patternVisual.workflowPatternRef,
      coordinationPolicyRef: patternVisual.coordinationPolicyRef,
      topologyRequirement,
      aggregationOwnerAgentId,
      decision: {
        status: decisionStatus,
        source: workflowPlan.source,
        rationale: patternDecision.rationale,
        confidence: workflowPlan.confidence,
        evidence: [
          ...[...observedEvidence].map(evidence => `observed:${evidence}`),
          ...patternDecision.activationEvidence.map(evidence => `proposed:${evidence}`),
          ...planEvidence,
          ...contributionEvidence,
        ],
        qualification,
        missingEvidence,
      },
      controlRefs: MISSION_EXECUTION_CONTROL_REFS,
      frameworkProjection: {
        framework: 'mastra',
        version: '1.79.0',
        ...patternVisual.mastra,
      },
      architecture: {
        id: topologyProposal.architectureCandidate.candidateId,
        kind: 'run_private_dynamic',
        label: `${patternVisual.label} mission architecture`,
        proposalSource: 'ai',
        patternBinding: topologyProposal.architectureCandidate.patternBinding,
        rationale: topologyProposal.architectureCandidate.rationale,
        roleIds: topologyProposal.architectureCandidate.roleIds,
        agentIds: topologyProposal.architectureCandidate.agentIds,
        relations: topologyProposal.architectureCandidate.relations.map(relation => ({
          ...relation,
        })),
      },
      swarm:
        topologyRequirement === 'architecture_and_swarm'
          ? {
              id: topologyProposal.swarmCandidate!.candidateId,
              kind: 'run_private_dynamic',
              label: 'Dynamic Goal Swarm',
              proposalSource: 'ai',
              selectionMode: topologyProposal.swarmCandidate!.selectionMode,
              coordinationPattern: topologyProposal.swarmCandidate!.coordinationPattern,
              scheduling: topologyProposal.swarmCandidate!.scheduling,
              maximumConcurrency: topologyProposal.swarmCandidate!.maximumConcurrency,
              decisionOwnerAgentId: topologyProposal.swarmCandidate!.decisionOwnerAgentId,
              rationale: topologyProposal.swarmCandidate!.rationale,
              memberGoalIds: executableGoals.map(goal => goal.id),
              memberAgentIds: topologyProposal.swarmCandidate!.memberAgentIds,
            }
          : null,
      dynamicAgentBlueprints: topologyProposal.dynamicAgentBlueprints.map(blueprint => ({
        ...blueprint,
        goalIds: [...blueprint.goalIds],
        dependsOnAgentIds: [...blueprint.dependsOnAgentIds],
      })),
    },
    goals,
  };
}

function observeTopologyEvidence(
  goals: readonly MissionGoalExecutionDocumentGoal[],
  workflowSteps: readonly MergedWorkflowStep[],
  aggregationOwnerAgentId: string,
): ReadonlySet<string> {
  const evidence = new Set<string>();
  const byGoalId = new Map(goals.map(goal => [goal.id, goal]));
  const hasOrderedDependency = goals.every(
    (goal, index) => index === 0 || goal.dependsOn.includes(goals[index - 1]!.id),
  );
  if (hasOrderedDependency) evidence.add('ordered_dependency');
  if (
    goals.length > 0 &&
    goals.every(goal => {
      const detail = goal.detail;
      return Boolean(
        goal.agent.instructions.trim() &&
        (detail?.deliverable || detail?.completionCriteria || detail?.validation),
      );
    })
  ) {
    evidence.add('exact_output_contract');
  }
  if (aggregationOwnerAgentId) {
    evidence.add('single_aggregation_owner');
    evidence.add('declared_aggregation_owner');
    evidence.add('decision_owner_retained');
    evidence.add('supervision_owner');
  }

  const independentPairs = goals.flatMap((left, leftIndex) =>
    goals
      .slice(leftIndex + 1)
      .flatMap(right =>
        !left.dependsOn.includes(right.id) && !right.dependsOn.includes(left.id)
          ? [[left, right] as const]
          : [],
      ),
  );
  if (independentPairs.length > 0) evidence.add('multiple_independent');
  if (
    independentPairs.length > 0 &&
    independentPairs.every(([left, right]) => !hasConflictingEffectClaim(left, right))
  ) {
    evidence.add('partitionable_context');
  }

  const validators = goals.filter(goal => goal.agent.role === 'review');
  const contributors = goals.filter(goal => goal.agent.role !== 'review');
  if (
    validators.length > 0 &&
    contributors.length > 0 &&
    validators.every(validator =>
      contributors.every(contributor => validator.agent.id !== contributor.agent.id),
    )
  ) {
    evidence.add('separable_validation');
  }
  if (
    validators.length > 0 &&
    validators.every(validator =>
      Boolean(
        validator.detail?.validation ||
        validator.detail?.completionCriteria ||
        byGoalId.get(validator.dependsOn[0] ?? '')?.detail?.validation,
      ),
    )
  ) {
    evidence.add('frozen_criteria');
  }
  if (
    validators.length > 0 &&
    workflowSteps.length > 0 &&
    workflowSteps.every(step => Number.isInteger(step.maxCoordination) && step.maxCoordination > 0)
  ) {
    evidence.add('bounded_revision');
  }

  const distinctRoles = new Set(goals.map(goal => goal.agent.role));
  if (distinctRoles.size > 1) evidence.add('specialized_capability_required');
  if (
    goals.length > 0 &&
    goals.every(
      goal => goal.validationStatus === 'approved' && goal.agent.providerId && goal.agent.model,
    )
  ) {
    evidence.add('qualified_candidates_available');
  }
  if (
    workflowSteps.length > 0 &&
    workflowSteps.every(step => Number.isInteger(step.maxCoordination) && step.maxCoordination > 0)
  ) {
    evidence.add('qualified_member_bounds');
    evidence.add('bounded_delegation');
  }
  return evidence;
}

function hasConflictingEffectClaim(
  left: MissionGoalExecutionDocumentGoal,
  right: MissionGoalExecutionDocumentGoal,
): boolean {
  return left.effectClaims.some(leftClaim =>
    right.effectClaims.some(rightClaim => leftClaim.resource === rightClaim.resource),
  );
}

export function createMissionChatExecutionContext(
  mission: WorkspaceMissionSnapshotDto | undefined,
  workflowSteps: readonly MergedWorkflowStep[],
  workflowPlan?: WorkflowPlan | null,
): Extract<ChatContextRefDto, { kind: 'mission_doc' }> | undefined {
  const body = createMissionGoalExecutionDocument(mission, workflowSteps, workflowPlan);
  if (!body) return undefined;

  return {
    kind: 'mission_doc',
    id: `mission-execution:${body.mission.id}`,
    label: `${body.mission.title} · goal execution`,
    excerpt: `${body.goals.length} goals · ${body.topology.workflowPattern} · ${body.topology.topologyRequirement}`,
    body: JSON.stringify(body),
  };
}

export function createMissionChatReferenceContext(
  mission: WorkspaceMissionSnapshotDto | undefined,
): Extract<ChatContextRefDto, { kind: 'mission_doc' }> | undefined {
  if (!mission) return undefined;
  const goals = [...mission.goals]
    .sort((left, right) => left.order - right.order)
    .map(goal => ({
      id: goal.id,
      title: goal.title,
      category: goal.category ?? '기타',
      order: goal.order,
      status: goal.status,
      progress: goal.progress,
      detail: goal.detail,
      suggestedAgentKinds: goal.suggestedAgentKinds,
    }));
  const body: MissionChatReferenceDocument = {
    schema: MISSION_REFERENCE_SCHEMA,
    mission: {
      id: mission.id,
      title: mission.title,
      status: mission.status,
      detail: mission.detail,
    },
    goals,
  };

  return {
    kind: 'mission_doc',
    id: `mission-reference:${mission.id}`,
    label: `${mission.title} · context`,
    excerpt: `${goals.length} goals · reference only`,
    body: JSON.stringify(body),
  };
}
