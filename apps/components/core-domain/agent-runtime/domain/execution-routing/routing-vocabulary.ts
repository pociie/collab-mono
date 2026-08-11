export const ROUTING_WORK_PURPOSES = Object.freeze([
  'explain',
  'research',
  'diagnose',
  'plan',
  'design',
  'implement',
  'refactor',
  'validate',
  'integrate',
  'monitor',
  'recover',
  'deliver',
] as const);

export type RoutingWorkPurpose = (typeof ROUTING_WORK_PURPOSES)[number];

export const ROUTING_EXECUTION_MODES = Object.freeze([
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
] as const);

export type RoutingExecutionMode = (typeof ROUTING_EXECUTION_MODES)[number];

export const ROUTING_COMMON_WORKSTREAMS = Object.freeze([
  'planning',
  'design',
  'implementation',
  'review',
  'validation_testing',
  'security',
  'data_migration',
  'integration',
  'delivery',
  'operations',
  'documentation',
  'frontend_implementation',
  'backend_implementation',
  'performance',
] as const);

export type RoutingCommonWorkstream = (typeof ROUTING_COMMON_WORKSTREAMS)[number];

export const ROUTING_PATTERN_IDS = Object.freeze([
  'pipeline',
  'expert_pool',
  'generator_validator',
  'fan_out_fan_in',
  'hierarchical_delegation',
  'supervisor',
] as const);

export type RoutingPatternId = (typeof ROUTING_PATTERN_IDS)[number];

export const ROUTING_COORDINATOR_MODES = Object.freeze([
  'local_owner',
  'coordination_and_integration',
  'coordination_only',
] as const);

export type RoutingCoordinatorMode = (typeof ROUTING_COORDINATOR_MODES)[number];

export const ROUTING_CAPABILITY_IDS = Object.freeze([
  'model_inference',
  'context_retrieval',
  'workspace_read',
  'artifact_write',
  'workspace_write',
  'command_execute',
  'network_access',
  'mcp_use',
  'agent_dispatch',
  'agent_delegate',
  'validation_execute',
  'commit_create',
  'pr_integrate',
  'external_action',
  'session_observe',
  'session_control',
] as const);

export type RoutingCapabilityId = (typeof ROUTING_CAPABILITY_IDS)[number];

export const ROUTING_UNRESOLVED_OUTCOMES = Object.freeze([
  'allow_degraded',
  'require_context',
  'require_approval',
  'rescope',
  'block',
] as const);

export type RoutingUnresolvedOutcome = (typeof ROUTING_UNRESOLVED_OUTCOMES)[number];

export const ROUTING_EVIDENCE_KINDS = Object.freeze([
  'source',
  'context',
  'classification',
  'policy',
  'authority',
  'execution',
  'tool_result',
  'worker_output',
  'decision',
  'validation',
  'delivery',
  'observation',
  'recovery',
] as const);

export type RoutingEvidenceKind = (typeof ROUTING_EVIDENCE_KINDS)[number];

export const ROUTING_EVIDENCE_TIER_IDS = Object.freeze(['E0', 'E1', 'E2', 'E3', 'E4'] as const);

export type RoutingEvidenceTierId = (typeof ROUTING_EVIDENCE_TIER_IDS)[number];

export const ROUTING_EVIDENCE_VERIFICATIONS = Object.freeze([
  'producer_record',
  'source_attribution',
  'focused_validation',
  'fan_in_and_delivery_validation',
  'independent_validation_and_accepted_gate',
] as const);

export type RoutingEvidenceVerification = (typeof ROUTING_EVIDENCE_VERIFICATIONS)[number];

export const ROUTING_EVIDENCE_DURABILITIES = Object.freeze([
  'ephemeral',
  'session',
  'delivery',
  'governance',
] as const);

export type RoutingEvidenceDurability = (typeof ROUTING_EVIDENCE_DURABILITIES)[number];

export interface RoutingEvidenceRequirement {
  readonly tierId: RoutingEvidenceTierId;
  readonly meaning: string;
  readonly requiredKinds: readonly RoutingEvidenceKind[];
  readonly verification: RoutingEvidenceVerification;
  readonly durability: RoutingEvidenceDurability;
}

const evidenceRequirement = <T extends RoutingEvidenceRequirement>(value: T): Readonly<T> =>
  Object.freeze({
    ...value,
    requiredKinds: Object.freeze([...value.requiredKinds]),
  });

export const ROUTING_EVIDENCE_REQUIREMENTS: Readonly<
  Record<RoutingEvidenceTierId, RoutingEvidenceRequirement>
> = Object.freeze({
  E0: evidenceRequirement({
    tierId: 'E0',
    meaning: 'Minimal correlation for direct communication.',
    requiredKinds: ['classification', 'execution'],
    verification: 'producer_record',
    durability: 'ephemeral',
  }),
  E1: evidenceRequirement({
    tierId: 'E1',
    meaning: 'Sourced and freshness-aware evidence for investigation.',
    requiredKinds: ['source', 'context', 'classification', 'decision'],
    verification: 'source_attribution',
    durability: 'session',
  }),
  E2: evidenceRequirement({
    tierId: 'E2',
    meaning: 'Reproducible evidence for one bounded task.',
    requiredKinds: ['source', 'policy', 'execution', 'tool_result', 'validation', 'decision'],
    verification: 'focused_validation',
    durability: 'session',
  }),
  E3: evidenceRequirement({
    tierId: 'E3',
    meaning: 'Traceable evidence for checkpointed loops and multi-assignment orchestration.',
    requiredKinds: [
      'source',
      'policy',
      'execution',
      'worker_output',
      'decision',
      'validation',
      'delivery',
      'observation',
      'recovery',
    ],
    verification: 'fan_in_and_delivery_validation',
    durability: 'delivery',
  }),
  E4: evidenceRequirement({
    tierId: 'E4',
    meaning: 'Auditable authority and acceptance evidence for protected work.',
    requiredKinds: [
      'source',
      'policy',
      'authority',
      'execution',
      'worker_output',
      'decision',
      'validation',
      'delivery',
      'observation',
      'recovery',
    ],
    verification: 'independent_validation_and_accepted_gate',
    durability: 'governance',
  }),
});

export const ROUTING_CANDIDATE_CONTRACT_VERSION = 'engineering-routing-candidate-v1' as const;
export const ROUTING_EFFECTIVE_CONTRACT_VERSION = 'engineering-routing-effective-v1' as const;

export const ROUTING_STANDARD_EFFECT_IDS = Object.freeze([
  'workspace_read',
  'artifact_write',
  'mutation',
  'command_execution',
  'external_action',
  'dispatch',
  'commit',
  'completion',
  'session_observation',
  'session_control',
] as const);

export type RoutingStandardEffectId = (typeof ROUTING_STANDARD_EFFECT_IDS)[number];

export function evidenceRequirementForTier(
  tierId: RoutingEvidenceTierId,
): RoutingEvidenceRequirement {
  return ROUTING_EVIDENCE_REQUIREMENTS[tierId];
}
