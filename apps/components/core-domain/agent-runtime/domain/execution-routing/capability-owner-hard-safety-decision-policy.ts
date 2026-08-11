import type {
  RoutingCapabilityDecision,
  RoutingCapabilityRequest,
} from './routing-domain-contract.js';
import { ROUTING_CAPABILITY_IDS, type RoutingCapabilityId } from './routing-vocabulary.js';

const MAX_REF_LENGTH = 256;
const MAX_REF_LIST_ITEMS = 64;
const MAX_FACT_LIST_ITEMS = 256;
const MAX_MATERIAL_SCAN_DEPTH = 32;
const MAX_MATERIAL_SCAN_ENTRIES = 32_768;
const VALUE_SAFE_REF = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]*$/;

const REPLAYABLE_AUTHORITY_KEYS = new Set([
  'authorization',
  'authtoken',
  'accesstoken',
  'refreshtoken',
  'apikey',
  'secret',
  'password',
  'credential',
  'credentials',
  'authoritymaterial',
  'replayableauthority',
]);

const PRIVATE_REASONING_KEYS = new Set([
  'reason',
  'reasons',
  'rationale',
  'analysis',
  'thinking',
  'chainofthought',
  'prompt',
  'promptexcerpt',
  'modeloutput',
  'rawevidence',
  'content',
]);

export const CAPABILITY_OWNER_HARD_SAFETY_OUTCOMES = Object.freeze([
  'allow',
  'allow_degraded',
  'require_context',
  'require_approval',
  'block',
] as const);

export type CapabilityOwnerHardSafetyOutcome =
  (typeof CAPABILITY_OWNER_HARD_SAFETY_OUTCOMES)[number];

export const ROUTING_HARD_SAFETY_FLOOR_IDS = Object.freeze([
  'explicit_user_denial',
  'secret_containment',
  'sandbox_boundary',
  'positive_workspace_authority',
  'destructive_external_action',
  'public_contract_change',
  'production_release',
  'cancellation_and_expiry',
  'authority_non_replay',
] as const);

export type RoutingHardSafetyFloorId = (typeof ROUTING_HARD_SAFETY_FLOOR_IDS)[number];

export const ROUTING_HARD_SAFETY_ASSESSMENTS = Object.freeze([
  'satisfied',
  'not_applicable',
  'violated',
  'unresolved',
] as const);

export type RoutingHardSafetyAssessment = (typeof ROUTING_HARD_SAFETY_ASSESSMENTS)[number];

export interface CapabilityOwnerHardSafetyRequestFact {
  readonly requestRef: string;
  readonly derivationRef: string;
  readonly request: RoutingCapabilityRequest;
}

export interface CapabilityOwnerDecisionFact {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly capabilityId: RoutingCapabilityId;
  readonly ownerRef: string;
  readonly ownerPolicyRef: string;
  readonly ownerDecisionRef: string;
  readonly outcome: CapabilityOwnerHardSafetyOutcome;
  readonly authorityRequirement: 'not_required' | 'required';
  readonly positiveAuthorityRef?: string;
  readonly requiredHardSafetyFloorIds: readonly RoutingHardSafetyFloorId[];
  readonly requiredActionRefs?: readonly string[];
  readonly causationRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export type RoutingHardSafetyFact =
  | {
      readonly sliceRef: string;
      readonly boundedOutcomeRef: string;
      readonly capabilityId: RoutingCapabilityId;
      readonly safetyFactRef: string;
      readonly floorId: RoutingHardSafetyFloorId;
      readonly assessment: Exclude<RoutingHardSafetyAssessment, 'unresolved'>;
      readonly causationRefs: readonly string[];
      readonly evidenceRefs: readonly string[];
    }
  | {
      readonly sliceRef: string;
      readonly boundedOutcomeRef: string;
      readonly capabilityId: RoutingCapabilityId;
      readonly safetyFactRef: string;
      readonly floorId: RoutingHardSafetyFloorId;
      readonly assessment: 'unresolved';
      readonly unresolvedOutcome: 'require_context' | 'require_approval';
      readonly requiredActionRefs: readonly string[];
      readonly causationRefs: readonly string[];
      readonly evidenceRefs: readonly string[];
    };

export interface CapabilityOwnerHardSafetyDecisionInput {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly requestFacts: readonly CapabilityOwnerHardSafetyRequestFact[];
  readonly ownerDecisionFacts: readonly CapabilityOwnerDecisionFact[];
  readonly hardSafetyFacts: readonly RoutingHardSafetyFact[];
  readonly evaluationEvidenceRefs: readonly string[];
}

export interface AppliedRoutingHardSafetyFact {
  readonly safetyFactRef: string;
  readonly floorId: RoutingHardSafetyFloorId;
  readonly assessment: RoutingHardSafetyAssessment;
  readonly unresolvedOutcome?: 'require_context' | 'require_approval';
  readonly requiredActionRefs?: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export interface CapabilityOwnerHardSafetyEvaluation {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly requestRef: string;
  readonly derivationRef: string;
  readonly capabilityId: RoutingCapabilityId;
  readonly requestRequirement: 'required' | 'optional';
  readonly ownerRef: string;
  readonly ownerPolicyRef: string;
  readonly ownerDecisionRef: string;
  readonly authorityRequirement: 'not_required' | 'required';
  readonly positiveAuthorityRef?: string;
  readonly outcome: CapabilityOwnerHardSafetyOutcome;
  readonly requiredHardSafetyFloorIds: readonly RoutingHardSafetyFloorId[];
  readonly appliedHardSafetyFloorIds: readonly RoutingHardSafetyFloorId[];
  readonly requiredActionRefs: readonly string[];
  readonly requestEvidenceRefs: readonly string[];
  readonly ownerEvidenceRefs: readonly string[];
  readonly hardSafetyEvidence: readonly AppliedRoutingHardSafetyFact[];
  readonly evidenceRefs: readonly string[];
  readonly authoritySource: 'capability_owner_policy';
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
}

interface CapabilityOwnerHardSafetyDecisionBase {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly evaluations: readonly CapabilityOwnerHardSafetyEvaluation[];
  readonly routingCapabilityDecisions: readonly RoutingCapabilityDecision[];
  readonly evaluationEvidenceRefs: readonly string[];
  readonly authoritySource: 'capability_owner_policy';
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
}

export interface ResolvedCapabilityOwnerHardSafetyDecision extends CapabilityOwnerHardSafetyDecisionBase {
  readonly status: 'resolved';
}

export interface UnresolvedCapabilityOwnerHardSafetyDecision extends CapabilityOwnerHardSafetyDecisionBase {
  readonly status: 'unresolved';
  readonly unresolvedOutcomes: readonly ('require_context' | 'require_approval')[];
  readonly requiredActionRefs: readonly string[];
}

export type CapabilityOwnerHardSafetyDecision =
  | ResolvedCapabilityOwnerHardSafetyDecision
  | UnresolvedCapabilityOwnerHardSafetyDecision;

export type CapabilityOwnerHardSafetyDecisionErrorReason =
  | 'material_invalid'
  | 'ref_invalid'
  | 'duplicate_ref'
  | 'capability_invalid'
  | 'owner_outcome_invalid'
  | 'authority_invalid'
  | 'floor_invalid'
  | 'safety_assessment_invalid'
  | 'identity_mismatch'
  | 'causation_missing'
  | 'safety_subset_invalid'
  | 'evidence_empty'
  | 'replayable_authority_material';

export class CapabilityOwnerHardSafetyDecisionError extends Error {
  readonly name = 'CapabilityOwnerHardSafetyDecisionError';
  readonly wouldBlock = true;
  readonly authorityEffect = 'none';
  readonly runtimeEffect = 'none';

  constructor(readonly reason: CapabilityOwnerHardSafetyDecisionErrorReason) {
    super(`capability-owner hard-safety decision blocked: ${reason}`);
  }
}

interface ValidatedDecisionFacts {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly requestFacts: readonly CapabilityOwnerHardSafetyRequestFact[];
  readonly ownerDecisionFacts: readonly CapabilityOwnerDecisionFact[];
  readonly hardSafetyFacts: readonly RoutingHardSafetyFact[];
  readonly evaluationEvidenceRefs: readonly string[];
}

const OUTCOME_PRECEDENCE: Readonly<Record<CapabilityOwnerHardSafetyOutcome, number>> =
  Object.freeze({
    allow: 0,
    allow_degraded: 1,
    require_context: 2,
    require_approval: 3,
    block: 4,
  });

export function decideCapabilityOwnerHardSafety(input: unknown): CapabilityOwnerHardSafetyDecision {
  try {
    assertValueSafeMaterial(input);
    const facts = decisionFactsFrom(input);
    return deepFreeze(decisionFrom(facts));
  } catch (error) {
    throw normalizedDecisionError(error);
  }
}

function decisionFrom(facts: ValidatedDecisionFacts): CapabilityOwnerHardSafetyDecision {
  const owners = new Map(
    facts.ownerDecisionFacts.map(owner => [owner.capabilityId, owner] as const),
  );
  const safetyByCapability = new Map<RoutingCapabilityId, RoutingHardSafetyFact[]>();
  for (const safety of facts.hardSafetyFacts) {
    const current = safetyByCapability.get(safety.capabilityId) ?? [];
    current.push(safety);
    safetyByCapability.set(safety.capabilityId, current);
  }

  const evaluations = [...facts.requestFacts].sort(compareRequestFacts).map(requestFact => {
    const owner = owners.get(requestFact.request.capabilityId);
    if (!owner) throw new CapabilityOwnerHardSafetyDecisionError('identity_mismatch');
    const safetyFacts = (safetyByCapability.get(requestFact.request.capabilityId) ?? []).sort(
      compareSafetyFacts,
    );
    return evaluationFrom(facts, requestFact, owner, safetyFacts);
  });

  const evaluationEvidenceRefs = sortedValues([
    ...facts.evaluationEvidenceRefs,
    ...evaluations.flatMap(evaluation => evaluation.evidenceRefs),
  ]);
  const unresolved = evaluations.filter(
    evaluation =>
      evaluation.outcome === 'require_context' || evaluation.outcome === 'require_approval',
  );

  const base = {
    sliceRef: facts.sliceRef,
    boundedOutcomeRef: facts.boundedOutcomeRef,
    evaluations,
    evaluationEvidenceRefs,
    authoritySource: 'capability_owner_policy' as const,
    authorityEffect: 'none' as const,
    runtimeEffect: 'none' as const,
  };

  if (unresolved.length > 0) {
    const unresolvedOutcomes = CAPABILITY_OWNER_HARD_SAFETY_OUTCOMES.filter(
      (outcome): outcome is 'require_context' | 'require_approval' =>
        (outcome === 'require_context' || outcome === 'require_approval') &&
        unresolved.some(evaluation => evaluation.outcome === outcome),
    );
    return {
      ...base,
      status: 'unresolved',
      routingCapabilityDecisions: [],
      unresolvedOutcomes,
      requiredActionRefs: sortedValues(
        unresolved.flatMap(evaluation => evaluation.requiredActionRefs),
      ),
    };
  }

  return {
    ...base,
    status: 'resolved',
    routingCapabilityDecisions: evaluations.map(routingCapabilityDecisionFrom),
  };
}

function evaluationFrom(
  facts: ValidatedDecisionFacts,
  requestFact: CapabilityOwnerHardSafetyRequestFact,
  owner: CapabilityOwnerDecisionFact,
  safetyFacts: readonly RoutingHardSafetyFact[],
): CapabilityOwnerHardSafetyEvaluation {
  const outcome = safetyFacts.reduce(
    (current, safety) => moreRestrictiveOutcome(current, outcomeFrom(safety)),
    owner.outcome,
  );
  const hardSafetyEvidence = safetyFacts.map(appliedSafetyFactFrom);
  const requiredActionRefs = sortedValues([
    ...(owner.requiredActionRefs ?? []),
    ...safetyFacts.flatMap(safety =>
      safety.assessment === 'unresolved' ? safety.requiredActionRefs : [],
    ),
  ]);
  const evidenceRefs = sortedValues([
    ...facts.evaluationEvidenceRefs,
    ...requestFact.request.evidenceRefs,
    ...owner.evidenceRefs,
    ...safetyFacts.flatMap(safety => safety.evidenceRefs),
  ]);

  return {
    sliceRef: facts.sliceRef,
    boundedOutcomeRef: facts.boundedOutcomeRef,
    requestRef: requestFact.requestRef,
    derivationRef: requestFact.derivationRef,
    capabilityId: requestFact.request.capabilityId,
    requestRequirement: requestFact.request.requirement,
    ownerRef: owner.ownerRef,
    ownerPolicyRef: owner.ownerPolicyRef,
    ownerDecisionRef: owner.ownerDecisionRef,
    authorityRequirement: owner.authorityRequirement,
    ...(owner.positiveAuthorityRef ? { positiveAuthorityRef: owner.positiveAuthorityRef } : {}),
    outcome,
    requiredHardSafetyFloorIds: [...owner.requiredHardSafetyFloorIds],
    appliedHardSafetyFloorIds: safetyFacts.map(safety => safety.floorId),
    requiredActionRefs,
    requestEvidenceRefs: sortedValues(requestFact.request.evidenceRefs),
    ownerEvidenceRefs: sortedValues(owner.evidenceRefs),
    hardSafetyEvidence,
    evidenceRefs,
    authoritySource: 'capability_owner_policy',
    authorityEffect: 'none',
    runtimeEffect: 'none',
  };
}

function appliedSafetyFactFrom(safety: RoutingHardSafetyFact): AppliedRoutingHardSafetyFact {
  return {
    safetyFactRef: safety.safetyFactRef,
    floorId: safety.floorId,
    assessment: safety.assessment,
    ...(safety.assessment === 'unresolved'
      ? {
          unresolvedOutcome: safety.unresolvedOutcome,
          requiredActionRefs: sortedValues(safety.requiredActionRefs),
        }
      : {}),
    evidenceRefs: sortedValues(safety.evidenceRefs),
  };
}

function outcomeFrom(safety: RoutingHardSafetyFact): CapabilityOwnerHardSafetyOutcome {
  if (safety.assessment === 'violated') return 'block';
  if (safety.assessment === 'unresolved') return safety.unresolvedOutcome;
  return 'allow';
}

function moreRestrictiveOutcome(
  left: CapabilityOwnerHardSafetyOutcome,
  right: CapabilityOwnerHardSafetyOutcome,
): CapabilityOwnerHardSafetyOutcome {
  return OUTCOME_PRECEDENCE[left] >= OUTCOME_PRECEDENCE[right] ? left : right;
}

function routingCapabilityDecisionFrom(
  evaluation: CapabilityOwnerHardSafetyEvaluation,
): RoutingCapabilityDecision {
  const decision =
    evaluation.outcome === 'allow'
      ? 'allowed'
      : evaluation.outcome === 'allow_degraded'
        ? 'degraded'
        : 'denied';
  return {
    capabilityId: evaluation.capabilityId,
    decision,
    ownerRef: evaluation.ownerRef,
    decisionRef: evaluation.ownerDecisionRef,
    evidenceRefs: [...evaluation.evidenceRefs],
  };
}

function decisionFactsFrom(input: unknown): ValidatedDecisionFacts {
  const material = exactRecord(
    input,
    [
      'sliceRef',
      'boundedOutcomeRef',
      'requestFacts',
      'ownerDecisionFacts',
      'hardSafetyFacts',
      'evaluationEvidenceRefs',
    ],
    [],
  );
  const sliceRef = valueSafeRef(ownValue(material, 'sliceRef'));
  const boundedOutcomeRef = valueSafeRef(ownValue(material, 'boundedOutcomeRef'));
  const requestFacts = factArray(ownValue(material, 'requestFacts')).map(requestFactFrom);
  const ownerDecisionFacts = factArray(ownValue(material, 'ownerDecisionFacts')).map(
    ownerDecisionFactFrom,
  );
  const hardSafetyFacts = factArray(ownValue(material, 'hardSafetyFacts')).map(hardSafetyFactFrom);

  assertUnique(requestFacts.map(fact => fact.requestRef));
  assertUnique(requestFacts.map(fact => fact.derivationRef));
  assertUnique(
    requestFacts.map(fact => fact.request.capabilityId),
    'identity_mismatch',
  );
  assertUnique(
    ownerDecisionFacts.map(fact => fact.capabilityId),
    'identity_mismatch',
  );
  assertUnique(hardSafetyFacts.map(fact => fact.safetyFactRef));
  assertUnique(
    hardSafetyFacts.map(fact => `${fact.capabilityId}:${fact.floorId}`),
    'safety_subset_invalid',
  );

  assertIdentityAndCausality(
    sliceRef,
    boundedOutcomeRef,
    requestFacts,
    ownerDecisionFacts,
    hardSafetyFacts,
  );

  return {
    sliceRef,
    boundedOutcomeRef,
    requestFacts,
    ownerDecisionFacts,
    hardSafetyFacts,
    evaluationEvidenceRefs: nonEmptyRefArray(ownValue(material, 'evaluationEvidenceRefs')),
  };
}

function requestFactFrom(value: unknown): CapabilityOwnerHardSafetyRequestFact {
  const material = exactRecord(value, ['requestRef', 'derivationRef', 'request'], []);
  return {
    requestRef: valueSafeRef(ownValue(material, 'requestRef')),
    derivationRef: valueSafeRef(ownValue(material, 'derivationRef')),
    request: routingCapabilityRequestFrom(ownValue(material, 'request')),
  };
}

function routingCapabilityRequestFrom(value: unknown): RoutingCapabilityRequest {
  const material = exactRecord(value, ['capabilityId', 'requirement', 'evidenceRefs'], []);
  return {
    capabilityId: enumValue(
      ownValue(material, 'capabilityId'),
      ROUTING_CAPABILITY_IDS,
      'capability_invalid',
    ),
    requirement: enumValue(
      ownValue(material, 'requirement'),
      ['required', 'optional'] as const,
      'capability_invalid',
    ),
    evidenceRefs: nonEmptyRefArray(ownValue(material, 'evidenceRefs')),
  };
}

function ownerDecisionFactFrom(value: unknown): CapabilityOwnerDecisionFact {
  const material = exactRecord(
    value,
    [
      'sliceRef',
      'boundedOutcomeRef',
      'capabilityId',
      'ownerRef',
      'ownerPolicyRef',
      'ownerDecisionRef',
      'outcome',
      'authorityRequirement',
      'requiredHardSafetyFloorIds',
      'causationRefs',
      'evidenceRefs',
    ],
    ['positiveAuthorityRef', 'requiredActionRefs'],
  );
  const outcome = enumValue(
    ownValue(material, 'outcome'),
    CAPABILITY_OWNER_HARD_SAFETY_OUTCOMES,
    'owner_outcome_invalid',
  );
  const authorityRequirement = enumValue(
    ownValue(material, 'authorityRequirement'),
    ['not_required', 'required'] as const,
    'authority_invalid',
  );
  const positiveAuthorityRef = optionalRef(material, 'positiveAuthorityRef');
  const requiredActionRefs = optionalNonEmptyRefArray(material, 'requiredActionRefs');

  assertAuthorityContract(outcome, authorityRequirement, positiveAuthorityRef);
  assertOwnerActionContract(outcome, requiredActionRefs);

  return {
    sliceRef: valueSafeRef(ownValue(material, 'sliceRef')),
    boundedOutcomeRef: valueSafeRef(ownValue(material, 'boundedOutcomeRef')),
    capabilityId: enumValue(
      ownValue(material, 'capabilityId'),
      ROUTING_CAPABILITY_IDS,
      'capability_invalid',
    ),
    ownerRef: valueSafeRef(ownValue(material, 'ownerRef')),
    ownerPolicyRef: valueSafeRef(ownValue(material, 'ownerPolicyRef')),
    ownerDecisionRef: valueSafeRef(ownValue(material, 'ownerDecisionRef')),
    outcome,
    authorityRequirement,
    ...(positiveAuthorityRef ? { positiveAuthorityRef } : {}),
    requiredHardSafetyFloorIds: sortedFloorIds(ownValue(material, 'requiredHardSafetyFloorIds')),
    ...(requiredActionRefs ? { requiredActionRefs } : {}),
    causationRefs: nonEmptyRefArray(ownValue(material, 'causationRefs')),
    evidenceRefs: nonEmptyRefArray(ownValue(material, 'evidenceRefs')),
  };
}

function hardSafetyFactFrom(value: unknown): RoutingHardSafetyFact {
  const discriminator = exactRecord(
    value,
    [
      'sliceRef',
      'boundedOutcomeRef',
      'capabilityId',
      'safetyFactRef',
      'floorId',
      'assessment',
      'causationRefs',
      'evidenceRefs',
    ],
    ['unresolvedOutcome', 'requiredActionRefs'],
  );
  const assessment = enumValue(
    ownValue(discriminator, 'assessment'),
    ROUTING_HARD_SAFETY_ASSESSMENTS,
    'safety_assessment_invalid',
  );
  const common = {
    sliceRef: valueSafeRef(ownValue(discriminator, 'sliceRef')),
    boundedOutcomeRef: valueSafeRef(ownValue(discriminator, 'boundedOutcomeRef')),
    capabilityId: enumValue(
      ownValue(discriminator, 'capabilityId'),
      ROUTING_CAPABILITY_IDS,
      'capability_invalid',
    ),
    safetyFactRef: valueSafeRef(ownValue(discriminator, 'safetyFactRef')),
    floorId: enumValue(
      ownValue(discriminator, 'floorId'),
      ROUTING_HARD_SAFETY_FLOOR_IDS,
      'floor_invalid',
    ),
    causationRefs: nonEmptyRefArray(ownValue(discriminator, 'causationRefs')),
    evidenceRefs: nonEmptyRefArray(ownValue(discriminator, 'evidenceRefs')),
  };

  if (assessment === 'unresolved') {
    const material = exactRecord(
      value,
      [
        'sliceRef',
        'boundedOutcomeRef',
        'capabilityId',
        'safetyFactRef',
        'floorId',
        'assessment',
        'unresolvedOutcome',
        'requiredActionRefs',
        'causationRefs',
        'evidenceRefs',
      ],
      [],
    );
    return {
      ...common,
      assessment,
      unresolvedOutcome: enumValue(
        ownValue(material, 'unresolvedOutcome'),
        ['require_context', 'require_approval'] as const,
        'safety_assessment_invalid',
      ),
      requiredActionRefs: nonEmptyRefArray(ownValue(material, 'requiredActionRefs')),
    };
  }

  exactRecord(
    value,
    [
      'sliceRef',
      'boundedOutcomeRef',
      'capabilityId',
      'safetyFactRef',
      'floorId',
      'assessment',
      'causationRefs',
      'evidenceRefs',
    ],
    [],
  );
  return { ...common, assessment };
}

function assertIdentityAndCausality(
  sliceRef: string,
  boundedOutcomeRef: string,
  requests: readonly CapabilityOwnerHardSafetyRequestFact[],
  owners: readonly CapabilityOwnerDecisionFact[],
  safetyFacts: readonly RoutingHardSafetyFact[],
): void {
  if (requests.length !== owners.length) {
    throw new CapabilityOwnerHardSafetyDecisionError('identity_mismatch');
  }

  for (const request of requests) {
    const owner = owners.find(candidate => candidate.capabilityId === request.request.capabilityId);
    if (!owner || owner.sliceRef !== sliceRef || owner.boundedOutcomeRef !== boundedOutcomeRef) {
      throw new CapabilityOwnerHardSafetyDecisionError('identity_mismatch');
    }
    if (
      !owner.causationRefs.includes(request.requestRef) ||
      !owner.causationRefs.includes(request.derivationRef)
    ) {
      throw new CapabilityOwnerHardSafetyDecisionError('causation_missing');
    }

    const appliedSafety = safetyFacts.filter(
      candidate => candidate.capabilityId === request.request.capabilityId,
    );
    if (
      !sameValues(
        appliedSafety.map(candidate => candidate.floorId).sort(compareFloorIds),
        owner.requiredHardSafetyFloorIds,
      )
    ) {
      throw new CapabilityOwnerHardSafetyDecisionError('safety_subset_invalid');
    }
    for (const safety of appliedSafety) {
      if (safety.sliceRef !== sliceRef || safety.boundedOutcomeRef !== boundedOutcomeRef) {
        throw new CapabilityOwnerHardSafetyDecisionError('identity_mismatch');
      }
      if (
        !safety.causationRefs.includes(request.requestRef) ||
        !safety.causationRefs.includes(request.derivationRef) ||
        !safety.causationRefs.includes(owner.ownerDecisionRef)
      ) {
        throw new CapabilityOwnerHardSafetyDecisionError('causation_missing');
      }
    }
  }

  if (
    owners.some(
      owner => !requests.some(request => request.request.capabilityId === owner.capabilityId),
    ) ||
    safetyFacts.some(
      safety => !requests.some(request => request.request.capabilityId === safety.capabilityId),
    )
  ) {
    throw new CapabilityOwnerHardSafetyDecisionError('identity_mismatch');
  }
}

function assertAuthorityContract(
  outcome: CapabilityOwnerHardSafetyOutcome,
  authorityRequirement: 'not_required' | 'required',
  positiveAuthorityRef: string | undefined,
): void {
  const allows = outcome === 'allow' || outcome === 'allow_degraded';
  const mustHaveAuthority = authorityRequirement === 'required' && allows;
  if (mustHaveAuthority !== Boolean(positiveAuthorityRef)) {
    throw new CapabilityOwnerHardSafetyDecisionError('authority_invalid');
  }
}

function assertOwnerActionContract(
  outcome: CapabilityOwnerHardSafetyOutcome,
  requiredActionRefs: readonly string[] | undefined,
): void {
  const requiresActions =
    outcome === 'allow_degraded' || outcome === 'require_context' || outcome === 'require_approval';
  if (requiresActions !== Boolean(requiredActionRefs)) {
    throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
  }
}

function exactRecord<K extends string>(
  value: unknown,
  requiredKeys: readonly K[],
  optionalKeys: readonly string[],
): Record<PropertyKey, unknown> {
  if (!isPlainRecord(value)) {
    throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
  }
  const keys = Reflect.ownKeys(value);
  const allowed = new Set<string>([...requiredKeys, ...optionalKeys]);
  if (
    keys.some(key => typeof key !== 'string' || !allowed.has(key)) ||
    requiredKeys.some(key => !keys.includes(key)) ||
    keys.some(key => {
      const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
      return !descriptor || !('value' in descriptor);
    })
  ) {
    throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
  }
  return value;
}

function isPlainRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Reflect.getPrototypeOf(value) === Object.prototype
  );
}

function ownValue(record: object, key: PropertyKey): unknown {
  const descriptor = Reflect.getOwnPropertyDescriptor(record, key);
  return descriptor && 'value' in descriptor ? descriptor.value : undefined;
}

function valueSafeRef(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > MAX_REF_LENGTH ||
    !VALUE_SAFE_REF.test(value)
  ) {
    throw new CapabilityOwnerHardSafetyDecisionError('ref_invalid');
  }
  return value;
}

function optionalRef(record: object, key: string): string | undefined {
  return Reflect.getOwnPropertyDescriptor(record, key)
    ? valueSafeRef(ownValue(record, key))
    : undefined;
}

function optionalNonEmptyRefArray(record: object, key: string): readonly string[] | undefined {
  return Reflect.getOwnPropertyDescriptor(record, key)
    ? nonEmptyRefArray(ownValue(record, key))
    : undefined;
}

function nonEmptyRefArray(value: unknown): readonly string[] {
  const refs = refArray(value);
  if (refs.length === 0) {
    throw new CapabilityOwnerHardSafetyDecisionError('evidence_empty');
  }
  return refs;
}

function refArray(value: unknown): readonly string[] {
  const refs = boundedArray(value, MAX_REF_LIST_ITEMS).map(valueSafeRef);
  assertUnique(refs);
  return refs;
}

function factArray(value: unknown): readonly unknown[] {
  return boundedArray(value, MAX_FACT_LIST_ITEMS);
}

function boundedArray(value: unknown, maximumItems: number): readonly unknown[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    value.length > maximumItems ||
    !hasOnlyDenseCanonicalArrayKeys(value)
  ) {
    throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
  }
  const items: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    items.push(ownValue(value, String(index)));
  }
  return items;
}

function hasOnlyDenseCanonicalArrayKeys(value: readonly unknown[]): boolean {
  const keys = Reflect.ownKeys(value);
  if (keys.length !== value.length + 1 || !keys.includes('length')) return false;
  return keys.every(key => {
    if (key === 'length') return true;
    if (typeof key !== 'string') return false;
    const index = Number(key);
    return Number.isInteger(index) && index >= 0 && index < value.length && String(index) === key;
  });
}

function enumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
  reason: CapabilityOwnerHardSafetyDecisionErrorReason,
): T {
  if (typeof value !== 'string' || !allowed.some(candidate => candidate === value)) {
    throw new CapabilityOwnerHardSafetyDecisionError(reason);
  }
  return value as T;
}

function sortedFloorIds(value: unknown): readonly RoutingHardSafetyFloorId[] {
  const floorIds = boundedArray(value, ROUTING_HARD_SAFETY_FLOOR_IDS.length).map(item =>
    enumValue(item, ROUTING_HARD_SAFETY_FLOOR_IDS, 'floor_invalid'),
  );
  assertUnique(floorIds, 'safety_subset_invalid');
  const sorted = [...floorIds].sort(compareFloorIds);
  if (!sameValues(floorIds, sorted)) {
    throw new CapabilityOwnerHardSafetyDecisionError('safety_subset_invalid');
  }
  return floorIds;
}

function assertUnique(
  values: readonly string[],
  reason: CapabilityOwnerHardSafetyDecisionErrorReason = 'duplicate_ref',
): void {
  if (new Set(values).size !== values.length) {
    throw new CapabilityOwnerHardSafetyDecisionError(reason);
  }
}

function sameValues<T>(left: readonly T[], right: readonly T[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function sortedValues(values: readonly string[]): readonly string[] {
  return [...new Set(values)].sort(compareStrings);
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareFloorIds(left: RoutingHardSafetyFloorId, right: RoutingHardSafetyFloorId): number {
  return ROUTING_HARD_SAFETY_FLOOR_IDS.indexOf(left) - ROUTING_HARD_SAFETY_FLOOR_IDS.indexOf(right);
}

function compareRequestFacts(
  left: CapabilityOwnerHardSafetyRequestFact,
  right: CapabilityOwnerHardSafetyRequestFact,
): number {
  const capabilityOrder =
    ROUTING_CAPABILITY_IDS.indexOf(left.request.capabilityId) -
    ROUTING_CAPABILITY_IDS.indexOf(right.request.capabilityId);
  if (capabilityOrder !== 0) return capabilityOrder;
  const requestOrder = compareStrings(left.requestRef, right.requestRef);
  return requestOrder !== 0
    ? requestOrder
    : compareStrings(left.derivationRef, right.derivationRef);
}

function compareSafetyFacts(left: RoutingHardSafetyFact, right: RoutingHardSafetyFact): number {
  const floorOrder = compareFloorIds(left.floorId, right.floorId);
  return floorOrder !== 0 ? floorOrder : compareStrings(left.safetyFactRef, right.safetyFactRef);
}

function assertValueSafeMaterial(value: unknown): void {
  type ScanFrame =
    | { readonly phase: 'enter'; readonly value: unknown; readonly depth: number }
    | { readonly phase: 'exit'; readonly value: object; readonly depth: number };

  const active = new WeakSet<object>();
  const completed = new WeakSet<object>();
  const stack: ScanFrame[] = [{ phase: 'enter', value, depth: 0 }];
  let visitedEntries = 0;

  while (stack.length > 0) {
    const frame = stack.pop();
    if (!frame) break;
    if (frame.phase === 'exit') {
      active.delete(frame.value);
      completed.add(frame.value);
      continue;
    }

    const candidate = frame.value;
    if (typeof candidate !== 'object' || candidate === null) continue;
    if (frame.depth > MAX_MATERIAL_SCAN_DEPTH) {
      throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
    }
    if (active.has(candidate)) {
      throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
    }
    if (completed.has(candidate)) continue;

    const prototype = Reflect.getPrototypeOf(candidate);
    if (prototype !== Object.prototype && prototype !== Array.prototype) {
      throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
    }

    active.add(candidate);
    stack.push({ phase: 'exit', value: candidate, depth: frame.depth });
    const keys = Reflect.ownKeys(candidate);
    visitedEntries += 1 + keys.length;
    if (visitedEntries > MAX_MATERIAL_SCAN_ENTRIES) {
      throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
    }

    for (let index = keys.length - 1; index >= 0; index -= 1) {
      const key = keys[index];
      if (typeof key !== 'string') {
        throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
      }
      const normalizedKey = key.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      if (REPLAYABLE_AUTHORITY_KEYS.has(normalizedKey)) {
        throw new CapabilityOwnerHardSafetyDecisionError('replayable_authority_material');
      }
      if (PRIVATE_REASONING_KEYS.has(normalizedKey)) {
        throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
      }
      const descriptor = Reflect.getOwnPropertyDescriptor(candidate, key);
      if (!descriptor || !('value' in descriptor)) {
        throw new CapabilityOwnerHardSafetyDecisionError('material_invalid');
      }
      stack.push({ phase: 'enter', value: descriptor.value, depth: frame.depth + 1 });
    }
  }
}

function normalizedDecisionError(error: unknown): CapabilityOwnerHardSafetyDecisionError {
  return error instanceof CapabilityOwnerHardSafetyDecisionError
    ? error
    : new CapabilityOwnerHardSafetyDecisionError('material_invalid');
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) deepFreeze(descriptor.value);
  }
  return Object.freeze(value);
}
