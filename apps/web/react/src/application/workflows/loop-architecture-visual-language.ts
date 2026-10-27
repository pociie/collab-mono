import type {
  WorkflowCoordinationPatternId,
  WorkflowPatternId,
} from '@collab/feature-agent-runtime/read-model';

export type LoopArchitectureLayout =
  | 'ordered_lane'
  | 'parallel_convergence'
  | 'capability_orbit'
  | 'revision_pair'
  | 'supervision_hub'
  | 'ownership_tree';

export interface LoopArchitecturePatternVisual {
  readonly id: WorkflowPatternId;
  readonly label: string;
  readonly shortLabel: string;
  readonly layout: LoopArchitectureLayout;
  readonly workflowPatternRef: string;
  readonly coordinationPolicyRef: string;
  readonly coordinationPattern: WorkflowCoordinationPatternId;
  readonly coordinationLabel: string;
  readonly boundaryLabel: string;
  readonly activationEvidence: readonly string[];
  readonly mastra: {
    readonly surface: 'workflow' | 'supervisor_agent';
    readonly support: 'runtime_adapter_available' | 'projection_only';
    readonly primitives: readonly string[];
    readonly rationale: string;
  };
}

export const LOOP_ARCHITECTURE_PATTERN_VISUALS: Readonly<
  Record<WorkflowPatternId, LoopArchitecturePatternVisual>
> = {
  pipeline: {
    id: 'pipeline',
    label: 'Pipeline',
    shortLabel: 'Pipeline',
    layout: 'ordered_lane',
    workflowPatternRef:
      'artifacts/loop-architecture/components/agentic-architecture/patterns/pipeline/workflow-pattern.json',
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/ordered-handoff/coordination-policy.json',
    coordinationPattern: 'ordered_handoff',
    coordinationLabel: 'Ordered handoff',
    boundaryLabel: 'Ordered ownership lane',
    activationEvidence: ['ordered_dependency', 'exact_output_contract', 'single_aggregation_owner'],
    mastra: {
      surface: 'workflow',
      support: 'runtime_adapter_available',
      primitives: ['createWorkflow()', '.then()'],
      rationale: '고정된 순차 handoff를 명시적 Workflow 단계로 materialize합니다.',
    },
  },
  fan_out_fan_in: {
    id: 'fan_out_fan_in',
    label: 'Fan-out / Fan-in',
    shortLabel: 'Fan-out',
    layout: 'parallel_convergence',
    workflowPatternRef:
      'artifacts/loop-architecture/components/agentic-architecture/patterns/fan-out-fan-in/workflow-pattern.json',
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/independent-fan-in/coordination-policy.json',
    coordinationPattern: 'independent_fan_in',
    coordinationLabel: 'Independent fan-in',
    boundaryLabel: 'Independent contribution field',
    activationEvidence: [
      'multiple_independent',
      'partitionable_context',
      'declared_aggregation_owner',
    ],
    mastra: {
      surface: 'workflow',
      support: 'runtime_adapter_available',
      primitives: ['createWorkflow()', '.parallel() / .foreach()'],
      rationale: '독립 기여 wave를 병렬 실행하고 후속 집계 단계로 수렴합니다.',
    },
  },
  expert_pool: {
    id: 'expert_pool',
    label: 'Expert Pool',
    shortLabel: 'Expert Pool',
    layout: 'capability_orbit',
    workflowPatternRef:
      'artifacts/loop-architecture/components/agentic-architecture/patterns/expert-pool/workflow-pattern.json',
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/capability-route-selection/coordination-policy.json',
    coordinationPattern: 'capability_route_selection',
    coordinationLabel: 'Capability route selection',
    boundaryLabel: 'Qualified capability pool',
    activationEvidence: [
      'specialized_capability_required',
      'qualified_candidates_available',
      'decision_owner_retained',
    ],
    mastra: {
      surface: 'workflow',
      support: 'projection_only',
      primitives: ['createWorkflow()', '.branch() / .agent()'],
      rationale: '역량 선택 규칙을 branch 또는 classifier 단계로 별도 materialize해야 합니다.',
    },
  },
  generator_validator: {
    id: 'generator_validator',
    label: 'Generator / Validator',
    shortLabel: 'G / V',
    layout: 'revision_pair',
    workflowPatternRef:
      'artifacts/loop-architecture/components/agentic-architecture/patterns/generator-validator/workflow-pattern.json',
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json',
    coordinationPattern: 'bounded_revision',
    coordinationLabel: 'Bounded revision',
    boundaryLabel: 'Author–validator boundary',
    activationEvidence: ['separable_validation', 'frozen_criteria', 'bounded_revision'],
    mastra: {
      surface: 'workflow',
      support: 'projection_only',
      primitives: ['createWorkflow()', '.dowhile() / .agent()'],
      rationale: '작성·독립 검증·유한 revision을 명시적 반복 경계로 materialize해야 합니다.',
    },
  },
  supervisor: {
    id: 'supervisor',
    label: 'Supervisor',
    shortLabel: 'Supervisor',
    layout: 'supervision_hub',
    workflowPatternRef:
      'artifacts/loop-architecture/components/agentic-architecture/patterns/supervisor/workflow-pattern.json',
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/adaptive-supervision/coordination-policy.json',
    coordinationPattern: 'adaptive_supervision',
    coordinationLabel: 'Adaptive supervision',
    boundaryLabel: 'Bounded supervision field',
    activationEvidence: [
      'dynamic_contribution_shape',
      'qualified_member_bounds',
      'supervision_owner',
    ],
    mastra: {
      surface: 'supervisor_agent',
      support: 'projection_only',
      primitives: ['Agent({ agents })', '.stream() / .generate()', 'delegation hooks'],
      rationale: '실행 중 적응형 위임에는 Mastra Supervisor Agent 어댑터가 추가로 필요합니다.',
    },
  },
  hierarchical_delegation: {
    id: 'hierarchical_delegation',
    label: 'Hierarchical Delegation',
    shortLabel: 'Hierarchy',
    layout: 'ownership_tree',
    workflowPatternRef:
      'artifacts/loop-architecture/components/agentic-architecture/patterns/hierarchical-delegation/workflow-pattern.json',
    coordinationPolicyRef:
      'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/hierarchical-synthesis/coordination-policy.json',
    coordinationPattern: 'hierarchical_synthesis',
    coordinationLabel: 'Hierarchical synthesis',
    boundaryLabel: 'Declared ownership levels',
    activationEvidence: [
      'multi_level_ownership',
      'bounded_delegation',
      'per_level_aggregation_owner',
    ],
    mastra: {
      surface: 'workflow',
      support: 'projection_only',
      primitives: ['nested workflows', '.parallel()', '.then()'],
      rationale: '레벨별 소유·지역 수렴·전역 수렴을 중첩 Workflow로 materialize해야 합니다.',
    },
  },
};

export function loopArchitecturePatternVisual(
  pattern: WorkflowPatternId,
): LoopArchitecturePatternVisual {
  return LOOP_ARCHITECTURE_PATTERN_VISUALS[pattern];
}
