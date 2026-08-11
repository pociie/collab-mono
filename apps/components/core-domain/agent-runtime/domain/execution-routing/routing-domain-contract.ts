import {
  ROUTING_CANDIDATE_CONTRACT_VERSION,
  ROUTING_CAPABILITY_IDS,
  ROUTING_COMMON_WORKSTREAMS,
  ROUTING_COORDINATOR_MODES,
  ROUTING_EFFECTIVE_CONTRACT_VERSION,
  ROUTING_EVIDENCE_REQUIREMENTS,
  ROUTING_EVIDENCE_TIER_IDS,
  ROUTING_EXECUTION_MODES,
  ROUTING_PATTERN_IDS,
  ROUTING_UNRESOLVED_OUTCOMES,
  ROUTING_WORK_PURPOSES,
  type RoutingCapabilityId,
  type RoutingCommonWorkstream,
  type RoutingCoordinatorMode,
  type RoutingEvidenceRequirement,
  type RoutingEvidenceTierId,
  type RoutingExecutionMode,
  type RoutingPatternId,
  type RoutingUnresolvedOutcome,
  type RoutingWorkPurpose,
} from './routing-vocabulary.js';

const MAX_ID_LENGTH = 128;
const MAX_REF_LENGTH = 256;
const MAX_LIST_ITEMS = 64;
const MAX_ROUTING_SLICES = 32;
const MAX_AUTHORITY_SCAN_DEPTH = 64;
const MAX_AUTHORITY_SCAN_ENTRIES = 4_096;
const VALUE_SAFE_MATERIAL = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]*$/;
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

export type RoutingDomainContractErrorReason =
  | 'material_invalid'
  | 'id_invalid'
  | 'ref_invalid'
  | 'duplicate_id'
  | 'evidence_empty'
  | 'purpose_invalid'
  | 'mode_invalid'
  | 'workstream_invalid'
  | 'qualified_workstream_unresolved'
  | 'pattern_graph_invalid'
  | 'coordinator_mode_invalid'
  | 'execution_surface_invalid'
  | 'capability_invalid'
  | 'owner_ref_missing'
  | 'effect_contradiction'
  | 'composition_unaccepted'
  | 'dependency_missing'
  | 'dependency_cycle'
  | 'effective_envelope_count_invalid'
  | 'unresolved_slice_effect_claim'
  | 'replayable_authority_material'
  | 'contract_version_invalid'
  | 'evidence_requirement_invalid'
  | 'budget_invalid';

export class RoutingDomainContractError extends Error {
  readonly name = 'RoutingDomainContractError';
  readonly wouldBlock = true;

  constructor(readonly reason: RoutingDomainContractErrorReason) {
    super(`execution routing contract blocked: ${reason}`);
  }
}

export interface RoutingPurposeRequirement {
  readonly purpose: RoutingWorkPurpose;
  readonly evidenceRefs: readonly string[];
}

export interface RoutingModeSelection {
  readonly selected?: RoutingExecutionMode;
  readonly alternatives: readonly RoutingExecutionMode[];
  readonly selectionEvidenceRefs: readonly string[];
}

export interface CommonRoutingWorkstreamRequirement {
  readonly kind: 'common';
  readonly workstreamId: RoutingCommonWorkstream;
  readonly responsibilityRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export interface QualifiedRoutingWorkstreamRequirement {
  readonly kind: 'qualified';
  readonly namespace: string;
  readonly workstreamId: string;
  readonly resolution: 'unresolved_registry';
  readonly responsibilityRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export type RoutingWorkstreamRequirement =
  | CommonRoutingWorkstreamRequirement
  | QualifiedRoutingWorkstreamRequirement;

export interface RoutingPatternNode {
  readonly nodeId: string;
  readonly patternId: RoutingPatternId;
  readonly evidenceRefs: readonly string[];
}

export interface RoutingPatternEdge {
  readonly fromNodeId: string;
  readonly toNodeId: string;
}

export interface RoutingPatternGraph {
  readonly nodes: readonly RoutingPatternNode[];
  readonly edges: readonly RoutingPatternEdge[];
}

export interface RoutingExecutionSurfaceCandidate {
  readonly surfaceId: string;
  readonly requirement: 'required' | 'preferred';
  readonly evidenceRefs: readonly string[];
}

export interface RoutingCapabilityRequest {
  readonly capabilityId: RoutingCapabilityId;
  readonly requirement: 'required' | 'optional';
  readonly evidenceRefs: readonly string[];
}

export interface RoutingModelProviderHint {
  readonly hintKind: 'model' | 'provider';
  readonly hintRef: string;
  readonly requirement: 'preferred' | 'optional';
  readonly evidenceRefs: readonly string[];
}

export interface RoutingHumanGateRequirement {
  readonly gateRef: string;
  readonly requirement: 'required' | 'optional';
  readonly evidenceRefs: readonly string[];
}

export interface RoutingBudget {
  readonly contextTokenBudget: number;
  readonly costBudget: number;
  readonly workerBudget: number;
  readonly retryBudget: number;
  readonly loopBudget: number;
  readonly parallelismBudget: number;
}

export interface RoutingDegradation {
  readonly strategy: 'none' | 'allow_optional_capability_loss' | 'rescope' | 'block';
  readonly evidenceRefs: readonly string[];
}

export interface RoutingAlternative {
  readonly alternativeId: string;
  readonly requestedOutcomeRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export interface RoutingProvenance {
  readonly sourceRevision: string;
  readonly producerRef: string;
  readonly correlationRef: string;
  readonly causationRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export type RoutingSliceState = 'candidate' | 'activated' | 'unresolved';

export interface RoutingSliceCandidate {
  readonly sliceId: string;
  readonly state: RoutingSliceState;
  readonly dependsOnSliceIds: readonly string[];
  readonly purposeRequirements: readonly RoutingPurposeRequirement[];
  readonly modeSelection: RoutingModeSelection;
  readonly workstreams: readonly RoutingWorkstreamRequirement[];
  readonly patternGraph: RoutingPatternGraph;
  readonly coordinatorMode: RoutingCoordinatorMode;
  readonly executionSurfaceCandidates: readonly RoutingExecutionSurfaceCandidate[];
  readonly capabilityRequests: readonly RoutingCapabilityRequest[];
  readonly modelProviderHints: readonly RoutingModelProviderHint[];
  readonly evidenceRequirements: readonly RoutingEvidenceRequirement[];
  readonly humanGateRequirements: readonly RoutingHumanGateRequirement[];
  readonly budget: RoutingBudget;
  readonly degradation: RoutingDegradation;
  readonly requestedEffects: readonly string[];
  readonly requestedOutcomeRefs: readonly string[];
  readonly alternatives: readonly RoutingAlternative[];
  readonly unresolvedOutcome?: RoutingUnresolvedOutcome;
  readonly candidateContractVersion: typeof ROUTING_CANDIDATE_CONTRACT_VERSION;
  readonly provenance: RoutingProvenance;
}

export interface RoutingCapabilityDecision {
  readonly capabilityId: RoutingCapabilityId;
  readonly decision: 'allowed' | 'denied' | 'degraded';
  readonly ownerRef: string;
  readonly decisionRef: string;
  readonly evidenceRefs: readonly string[];
}

export interface RoutingEffectDecision {
  readonly effectId: string;
  readonly decision: 'allowed' | 'denied';
  readonly ownerRef: string;
  readonly decisionRef: string;
  readonly evidenceRefs: readonly string[];
}

export interface RoutingHumanGateDecision {
  readonly gateRef: string;
  readonly status: 'accepted' | 'not_required';
  readonly ownerRef: string;
  readonly decisionRef: string;
  readonly evidenceRefs: readonly string[];
}

export interface RoutingExecutionSurfaceDecision {
  readonly surfaceId: string;
  readonly ownerRef: string;
  readonly decisionRef: string;
  readonly evidenceRefs: readonly string[];
}

export interface AcceptedRoutingCompositionRef {
  readonly compositionRef: string;
  readonly acceptanceRef: string;
  readonly status: 'accepted';
}

export interface EffectiveRoutingContractVersions {
  readonly candidate: typeof ROUTING_CANDIDATE_CONTRACT_VERSION;
  readonly effective: typeof ROUTING_EFFECTIVE_CONTRACT_VERSION;
}

export interface EffectiveRoutingEnvelope {
  readonly envelopeId: string;
  readonly sliceRef: string;
  readonly purposeRequirements: readonly RoutingPurposeRequirement[];
  readonly selectedMode: RoutingExecutionMode;
  readonly modeSelectionEvidenceRefs: readonly string[];
  readonly workstreams: readonly CommonRoutingWorkstreamRequirement[];
  readonly patternGraph: RoutingPatternGraph;
  readonly coordinatorMode: RoutingCoordinatorMode;
  readonly executionSurface: RoutingExecutionSurfaceDecision;
  readonly capabilityRequests: readonly RoutingCapabilityRequest[];
  readonly capabilityDecisions: readonly RoutingCapabilityDecision[];
  readonly modelProviderHints: readonly RoutingModelProviderHint[];
  readonly evidenceRequirements: readonly RoutingEvidenceRequirement[];
  readonly humanGates: readonly RoutingHumanGateDecision[];
  readonly budget: RoutingBudget;
  readonly degradation: RoutingDegradation;
  readonly requestedEffects: readonly string[];
  readonly allowedEffects: readonly string[];
  readonly effectDecisions: readonly RoutingEffectDecision[];
  readonly composition: AcceptedRoutingCompositionRef;
  readonly bindingRefs: readonly string[];
  readonly assignmentRefs: readonly string[];
  readonly ownershipClaimRefs: readonly string[];
  readonly sessionRef: string;
  readonly runRef: string;
  readonly contractVersions: EffectiveRoutingContractVersions;
  readonly provenance: RoutingProvenance;
  readonly authoritySource: 'owner_decisions_only';
}

export interface ExecutionRoutingPlan {
  readonly planId: string;
  readonly candidateSlices: readonly RoutingSliceCandidate[];
  readonly effectiveEnvelopes: readonly EffectiveRoutingEnvelope[];
  readonly provenance: RoutingProvenance;
}

export function createExecutionRoutingPlan(input: unknown): ExecutionRoutingPlan {
  try {
    return executionRoutingPlanFrom(input);
  } catch (error) {
    throw normalizedContractError(error);
  }
}

function executionRoutingPlanFrom(input: unknown): ExecutionRoutingPlan {
  assertNoReplayableAuthorityMaterial(input);
  const material = exactRecord(
    input,
    ['planId', 'candidateSlices', 'effectiveEnvelopes', 'provenance'],
    [],
  );
  const planId = valueSafeId(ownValue(material, 'planId'));
  const candidateSlices = boundedArray(ownValue(material, 'candidateSlices'), false).map(value =>
    routingSliceCandidateFrom(value),
  );
  if (candidateSlices.length > MAX_ROUTING_SLICES) {
    throw new RoutingDomainContractError('material_invalid');
  }
  assertUnique(candidateSlices.map(slice => slice.sliceId));
  assertSliceDependencies(candidateSlices);

  const effectiveEnvelopes = boundedArray(ownValue(material, 'effectiveEnvelopes'), true).map(
    value => effectiveRoutingEnvelopeFrom(value),
  );
  if (effectiveEnvelopes.length > candidateSlices.length) {
    throw new RoutingDomainContractError('effective_envelope_count_invalid');
  }
  assertUnique(effectiveEnvelopes.map(envelope => envelope.envelopeId));
  assertUnique(
    effectiveEnvelopes.map(envelope => envelope.sliceRef),
    'effective_envelope_count_invalid',
  );
  assertEnvelopeAssignments(candidateSlices, effectiveEnvelopes);

  return deepFreeze({
    planId,
    candidateSlices: [...candidateSlices].sort((left, right) =>
      left.sliceId.localeCompare(right.sliceId),
    ),
    effectiveEnvelopes: [...effectiveEnvelopes].sort((left, right) =>
      left.sliceRef.localeCompare(right.sliceRef),
    ),
    provenance: provenanceFrom(ownValue(material, 'provenance')),
  });
}

export function createEffectiveRoutingEnvelope(input: unknown): EffectiveRoutingEnvelope {
  try {
    assertNoReplayableAuthorityMaterial(input);
    return deepFreeze(effectiveRoutingEnvelopeFrom(input));
  } catch (error) {
    throw normalizedContractError(error);
  }
}

function routingSliceCandidateFrom(value: unknown): RoutingSliceCandidate {
  const material = exactRecord(
    value,
    [
      'sliceId',
      'state',
      'dependsOnSliceIds',
      'purposeRequirements',
      'modeSelection',
      'workstreams',
      'patternGraph',
      'coordinatorMode',
      'executionSurfaceCandidates',
      'capabilityRequests',
      'modelProviderHints',
      'evidenceRequirements',
      'humanGateRequirements',
      'budget',
      'degradation',
      'requestedEffects',
      'requestedOutcomeRefs',
      'alternatives',
      'candidateContractVersion',
      'provenance',
    ],
    ['unresolvedOutcome'],
  );
  const state = enumValue(ownValue(material, 'state'), ['candidate', 'activated', 'unresolved']);
  const unresolved = ownValue(material, 'unresolvedOutcome');
  const unresolvedOutcome =
    unresolved === undefined
      ? undefined
      : enumValue(unresolved, ROUTING_UNRESOLVED_OUTCOMES, 'material_invalid');
  if ((state === 'unresolved') !== (unresolvedOutcome !== undefined)) {
    throw new RoutingDomainContractError('material_invalid');
  }

  const purposeRequirements = purposeRequirementsFrom(ownValue(material, 'purposeRequirements'));
  const modeSelection = modeSelectionFrom(ownValue(material, 'modeSelection'));
  const workstreams = workstreamsFrom(ownValue(material, 'workstreams'), true);
  const patternGraph = patternGraphFrom(ownValue(material, 'patternGraph'));
  const executionSurfaceCandidates = executionSurfaceCandidatesFrom(
    ownValue(material, 'executionSurfaceCandidates'),
  );

  if (state === 'activated') {
    if (
      modeSelection.selected === undefined ||
      workstreams.some(workstream => workstream.kind === 'qualified') ||
      patternGraph.nodes.length === 0
    ) {
      throw new RoutingDomainContractError('qualified_workstream_unresolved');
    }
  }
  if (workstreams.some(workstream => workstream.kind === 'qualified') && state !== 'unresolved') {
    throw new RoutingDomainContractError('qualified_workstream_unresolved');
  }

  const candidateContractVersion = ownValue(material, 'candidateContractVersion');
  if (candidateContractVersion !== ROUTING_CANDIDATE_CONTRACT_VERSION) {
    throw new RoutingDomainContractError('contract_version_invalid');
  }

  return {
    sliceId: valueSafeId(ownValue(material, 'sliceId')),
    state,
    dependsOnSliceIds: refArray(ownValue(material, 'dependsOnSliceIds'), true),
    purposeRequirements,
    modeSelection,
    workstreams,
    patternGraph,
    coordinatorMode: enumValue(
      ownValue(material, 'coordinatorMode'),
      ROUTING_COORDINATOR_MODES,
      'coordinator_mode_invalid',
    ),
    executionSurfaceCandidates,
    capabilityRequests: capabilityRequestsFrom(ownValue(material, 'capabilityRequests')),
    modelProviderHints: modelProviderHintsFrom(ownValue(material, 'modelProviderHints')),
    evidenceRequirements: evidenceRequirementsFrom(ownValue(material, 'evidenceRequirements')),
    humanGateRequirements: humanGateRequirementsFrom(ownValue(material, 'humanGateRequirements')),
    budget: budgetFrom(ownValue(material, 'budget')),
    degradation: degradationFrom(ownValue(material, 'degradation')),
    requestedEffects: idArray(ownValue(material, 'requestedEffects'), true),
    requestedOutcomeRefs: refArray(ownValue(material, 'requestedOutcomeRefs'), false),
    alternatives: alternativesFrom(ownValue(material, 'alternatives')),
    ...(unresolvedOutcome ? { unresolvedOutcome } : {}),
    candidateContractVersion,
    provenance: provenanceFrom(ownValue(material, 'provenance')),
  };
}

function effectiveRoutingEnvelopeFrom(value: unknown): EffectiveRoutingEnvelope {
  const material = exactRecord(
    value,
    [
      'envelopeId',
      'sliceRef',
      'purposeRequirements',
      'selectedMode',
      'modeSelectionEvidenceRefs',
      'workstreams',
      'patternGraph',
      'coordinatorMode',
      'executionSurface',
      'capabilityRequests',
      'capabilityDecisions',
      'modelProviderHints',
      'evidenceRequirements',
      'humanGates',
      'budget',
      'degradation',
      'requestedEffects',
      'allowedEffects',
      'effectDecisions',
      'composition',
      'bindingRefs',
      'assignmentRefs',
      'ownershipClaimRefs',
      'sessionRef',
      'runRef',
      'contractVersions',
      'provenance',
    ],
    [],
  );

  const capabilityRequests = capabilityRequestsFrom(ownValue(material, 'capabilityRequests'));
  const capabilityDecisions = capabilityDecisionsFrom(
    ownValue(material, 'capabilityDecisions'),
    capabilityRequests,
  );
  const requestedEffects = idArray(ownValue(material, 'requestedEffects'), true);
  const allowedEffects = idArray(ownValue(material, 'allowedEffects'), true);
  const effectDecisions = effectDecisionsFrom(
    ownValue(material, 'effectDecisions'),
    requestedEffects,
    allowedEffects,
  );

  return {
    envelopeId: valueSafeId(ownValue(material, 'envelopeId')),
    sliceRef: valueSafeRef(ownValue(material, 'sliceRef')),
    purposeRequirements: purposeRequirementsFrom(ownValue(material, 'purposeRequirements')),
    selectedMode: enumValue(
      ownValue(material, 'selectedMode'),
      ROUTING_EXECUTION_MODES,
      'mode_invalid',
    ),
    modeSelectionEvidenceRefs: evidenceRefsFrom(ownValue(material, 'modeSelectionEvidenceRefs')),
    workstreams: workstreamsFrom(ownValue(material, 'workstreams'), false),
    patternGraph: patternGraphFrom(ownValue(material, 'patternGraph')),
    coordinatorMode: enumValue(
      ownValue(material, 'coordinatorMode'),
      ROUTING_COORDINATOR_MODES,
      'coordinator_mode_invalid',
    ),
    executionSurface: executionSurfaceDecisionFrom(ownValue(material, 'executionSurface')),
    capabilityRequests,
    capabilityDecisions,
    modelProviderHints: modelProviderHintsFrom(ownValue(material, 'modelProviderHints')),
    evidenceRequirements: evidenceRequirementsFrom(ownValue(material, 'evidenceRequirements')),
    humanGates: humanGateDecisionsFrom(ownValue(material, 'humanGates')),
    budget: budgetFrom(ownValue(material, 'budget')),
    degradation: degradationFrom(ownValue(material, 'degradation')),
    requestedEffects,
    allowedEffects,
    effectDecisions,
    composition: acceptedCompositionFrom(ownValue(material, 'composition')),
    bindingRefs: refArray(ownValue(material, 'bindingRefs'), true),
    assignmentRefs: refArray(ownValue(material, 'assignmentRefs'), true),
    ownershipClaimRefs: refArray(ownValue(material, 'ownershipClaimRefs'), true),
    sessionRef: valueSafeRef(ownValue(material, 'sessionRef')),
    runRef: valueSafeRef(ownValue(material, 'runRef')),
    contractVersions: effectiveContractVersionsFrom(ownValue(material, 'contractVersions')),
    provenance: provenanceFrom(ownValue(material, 'provenance')),
    authoritySource: 'owner_decisions_only',
  };
}

function purposeRequirementsFrom(value: unknown): readonly RoutingPurposeRequirement[] {
  const requirements = boundedArray(value, false).map(item => {
    const material = exactRecord(item, ['purpose', 'evidenceRefs'], []);
    return {
      purpose: enumValue(ownValue(material, 'purpose'), ROUTING_WORK_PURPOSES, 'purpose_invalid'),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(requirements.map(requirement => requirement.purpose));
  return requirements;
}

function modeSelectionFrom(value: unknown): RoutingModeSelection {
  const material = exactRecord(value, ['alternatives', 'selectionEvidenceRefs'], ['selected']);
  const selectedValue = ownValue(material, 'selected');
  const selected =
    selectedValue === undefined
      ? undefined
      : enumValue(selectedValue, ROUTING_EXECUTION_MODES, 'mode_invalid');
  const alternatives = enumArray(
    ownValue(material, 'alternatives'),
    ROUTING_EXECUTION_MODES,
    true,
    'mode_invalid',
  );
  if (selected === undefined && alternatives.length === 0) {
    throw new RoutingDomainContractError('mode_invalid');
  }
  if (selected !== undefined && alternatives.includes(selected)) {
    throw new RoutingDomainContractError('duplicate_id');
  }
  return {
    ...(selected ? { selected } : {}),
    alternatives,
    selectionEvidenceRefs: evidenceRefsFrom(ownValue(material, 'selectionEvidenceRefs')),
  };
}

function workstreamsFrom(
  value: unknown,
  allowQualified: true,
): readonly RoutingWorkstreamRequirement[];
function workstreamsFrom(
  value: unknown,
  allowQualified: false,
): readonly CommonRoutingWorkstreamRequirement[];
function workstreamsFrom(
  value: unknown,
  allowQualified: boolean,
): readonly RoutingWorkstreamRequirement[] {
  const workstreams = boundedArray(value, true).map(item => {
    if (!isPlainRecord(item)) throw new RoutingDomainContractError('workstream_invalid');
    const kind = ownValue(item, 'kind');
    if (kind === 'common') {
      const material = exactRecord(
        item,
        ['kind', 'workstreamId', 'responsibilityRefs', 'evidenceRefs'],
        [],
        'workstream_invalid',
      );
      return {
        kind: 'common' as const,
        workstreamId: enumValue(
          ownValue(material, 'workstreamId'),
          ROUTING_COMMON_WORKSTREAMS,
          'workstream_invalid',
        ),
        responsibilityRefs: refArray(ownValue(material, 'responsibilityRefs'), false),
        evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
      };
    }
    if (kind === 'qualified' && allowQualified) {
      const material = exactRecord(
        item,
        ['kind', 'namespace', 'workstreamId', 'resolution', 'responsibilityRefs', 'evidenceRefs'],
        [],
        'workstream_invalid',
      );
      if (ownValue(material, 'resolution') !== 'unresolved_registry') {
        throw new RoutingDomainContractError('qualified_workstream_unresolved');
      }
      return {
        kind: 'qualified' as const,
        namespace: valueSafeId(ownValue(material, 'namespace')),
        workstreamId: valueSafeId(ownValue(material, 'workstreamId')),
        resolution: 'unresolved_registry' as const,
        responsibilityRefs: refArray(ownValue(material, 'responsibilityRefs'), false),
        evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
      };
    }
    throw new RoutingDomainContractError('workstream_invalid');
  });
  assertUnique(
    workstreams.map(workstream =>
      workstream.kind === 'common'
        ? `common:${workstream.workstreamId}`
        : `qualified:${workstream.namespace}:${workstream.workstreamId}`,
    ),
  );
  return workstreams;
}

function patternGraphFrom(value: unknown): RoutingPatternGraph {
  const material = exactRecord(value, ['nodes', 'edges'], [], 'pattern_graph_invalid');
  const nodes = boundedArray(ownValue(material, 'nodes'), true).map(item => {
    const node = exactRecord(
      item,
      ['nodeId', 'patternId', 'evidenceRefs'],
      [],
      'pattern_graph_invalid',
    );
    return {
      nodeId: valueSafeId(ownValue(node, 'nodeId')),
      patternId: enumValue(
        ownValue(node, 'patternId'),
        ROUTING_PATTERN_IDS,
        'pattern_graph_invalid',
      ),
      evidenceRefs: evidenceRefsFrom(ownValue(node, 'evidenceRefs')),
    };
  });
  assertUnique(nodes.map(node => node.nodeId));
  const nodeIds = new Set(nodes.map(node => node.nodeId));
  const edges = boundedArray(ownValue(material, 'edges'), true).map(item => {
    const edge = exactRecord(item, ['fromNodeId', 'toNodeId'], [], 'pattern_graph_invalid');
    const fromNodeId = valueSafeId(ownValue(edge, 'fromNodeId'));
    const toNodeId = valueSafeId(ownValue(edge, 'toNodeId'));
    if (!nodeIds.has(fromNodeId) || !nodeIds.has(toNodeId) || fromNodeId === toNodeId) {
      throw new RoutingDomainContractError('pattern_graph_invalid');
    }
    return { fromNodeId, toNodeId };
  });
  assertUnique(edges.map(edge => `${edge.fromNodeId}->${edge.toNodeId}`));
  return {
    nodes: [...nodes].sort((left, right) => left.nodeId.localeCompare(right.nodeId)),
    edges: [...edges].sort((left, right) =>
      `${left.fromNodeId}->${left.toNodeId}`.localeCompare(
        `${right.fromNodeId}->${right.toNodeId}`,
      ),
    ),
  };
}

function executionSurfaceCandidatesFrom(
  value: unknown,
): readonly RoutingExecutionSurfaceCandidate[] {
  const candidates = boundedArray(value, false).map(item => {
    const material = exactRecord(
      item,
      ['surfaceId', 'requirement', 'evidenceRefs'],
      [],
      'execution_surface_invalid',
    );
    return {
      surfaceId: valueSafeId(ownValue(material, 'surfaceId')),
      requirement: enumValue(
        ownValue(material, 'requirement'),
        ['required', 'preferred'],
        'execution_surface_invalid',
      ),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(candidates.map(candidate => candidate.surfaceId));
  return candidates;
}

function executionSurfaceDecisionFrom(value: unknown): RoutingExecutionSurfaceDecision {
  const material = exactRecord(
    value,
    ['surfaceId', 'decisionRef', 'evidenceRefs'],
    ['ownerRef'],
    'execution_surface_invalid',
  );
  return {
    surfaceId: valueSafeId(ownValue(material, 'surfaceId')),
    ownerRef: ownerRefFrom(ownValue(material, 'ownerRef')),
    decisionRef: valueSafeRef(ownValue(material, 'decisionRef')),
    evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
  };
}

function capabilityRequestsFrom(value: unknown): readonly RoutingCapabilityRequest[] {
  const requests = boundedArray(value, true).map(item => {
    const material = exactRecord(
      item,
      ['capabilityId', 'requirement', 'evidenceRefs'],
      [],
      'capability_invalid',
    );
    return {
      capabilityId: enumValue(
        ownValue(material, 'capabilityId'),
        ROUTING_CAPABILITY_IDS,
        'capability_invalid',
      ),
      requirement: enumValue(
        ownValue(material, 'requirement'),
        ['required', 'optional'],
        'capability_invalid',
      ),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(requests.map(request => request.capabilityId));
  return requests;
}

function capabilityDecisionsFrom(
  value: unknown,
  requests: readonly RoutingCapabilityRequest[],
): readonly RoutingCapabilityDecision[] {
  const decisions = boundedArray(value, requests.length === 0).map(item => {
    const material = exactRecord(
      item,
      ['capabilityId', 'decision', 'decisionRef', 'evidenceRefs'],
      ['ownerRef'],
      'capability_invalid',
    );
    return {
      capabilityId: enumValue(
        ownValue(material, 'capabilityId'),
        ROUTING_CAPABILITY_IDS,
        'capability_invalid',
      ),
      decision: enumValue(
        ownValue(material, 'decision'),
        ['allowed', 'denied', 'degraded'],
        'capability_invalid',
      ),
      ownerRef: ownerRefFrom(ownValue(material, 'ownerRef')),
      decisionRef: valueSafeRef(ownValue(material, 'decisionRef')),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(decisions.map(decision => decision.capabilityId));
  if (
    decisions.length !== requests.length ||
    decisions.some(
      decision => !requests.some(request => request.capabilityId === decision.capabilityId),
    )
  ) {
    throw new RoutingDomainContractError('capability_invalid');
  }
  return decisions;
}

function modelProviderHintsFrom(value: unknown): readonly RoutingModelProviderHint[] {
  const hints = boundedArray(value, true).map(item => {
    const material = exactRecord(item, ['hintKind', 'hintRef', 'requirement', 'evidenceRefs'], []);
    return {
      hintKind: enumValue(ownValue(material, 'hintKind'), ['model', 'provider']),
      hintRef: valueSafeRef(ownValue(material, 'hintRef')),
      requirement: enumValue(ownValue(material, 'requirement'), ['preferred', 'optional']),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(hints.map(hint => `${hint.hintKind}:${hint.hintRef}`));
  return hints;
}

function evidenceRequirementsFrom(value: unknown): readonly RoutingEvidenceRequirement[] {
  const requirements = boundedArray(value, false).map(item => {
    const material = exactRecord(
      item,
      ['tierId', 'meaning', 'requiredKinds', 'verification', 'durability'],
      [],
      'evidence_requirement_invalid',
    );
    const tierId = enumValue(
      ownValue(material, 'tierId'),
      ROUTING_EVIDENCE_TIER_IDS,
      'evidence_requirement_invalid',
    );
    const canonical = ROUTING_EVIDENCE_REQUIREMENTS[tierId];
    const kinds = stringArray(
      ownValue(material, 'requiredKinds'),
      false,
      'evidence_requirement_invalid',
    );
    if (
      ownValue(material, 'meaning') !== canonical.meaning ||
      ownValue(material, 'verification') !== canonical.verification ||
      ownValue(material, 'durability') !== canonical.durability ||
      !orderedStringsEqual(kinds, canonical.requiredKinds)
    ) {
      throw new RoutingDomainContractError('evidence_requirement_invalid');
    }
    return {
      tierId,
      meaning: canonical.meaning,
      requiredKinds: [...canonical.requiredKinds],
      verification: canonical.verification,
      durability: canonical.durability,
    };
  });
  assertUnique(requirements.map(requirement => requirement.tierId));
  return requirements;
}

function humanGateRequirementsFrom(value: unknown): readonly RoutingHumanGateRequirement[] {
  const gates = boundedArray(value, true).map(item => {
    const material = exactRecord(item, ['gateRef', 'requirement', 'evidenceRefs'], []);
    return {
      gateRef: valueSafeRef(ownValue(material, 'gateRef')),
      requirement: enumValue(ownValue(material, 'requirement'), ['required', 'optional']),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(gates.map(gate => gate.gateRef));
  return gates;
}

function humanGateDecisionsFrom(value: unknown): readonly RoutingHumanGateDecision[] {
  const gates = boundedArray(value, true).map(item => {
    const material = exactRecord(
      item,
      ['gateRef', 'status', 'decisionRef', 'evidenceRefs'],
      ['ownerRef'],
    );
    return {
      gateRef: valueSafeRef(ownValue(material, 'gateRef')),
      status: enumValue(ownValue(material, 'status'), ['accepted', 'not_required']),
      ownerRef: ownerRefFrom(ownValue(material, 'ownerRef')),
      decisionRef: valueSafeRef(ownValue(material, 'decisionRef')),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(gates.map(gate => gate.gateRef));
  return gates;
}

const BUDGET_KEYS = [
  'contextTokenBudget',
  'costBudget',
  'workerBudget',
  'retryBudget',
  'loopBudget',
  'parallelismBudget',
] as const satisfies readonly (keyof RoutingBudget)[];

function budgetFrom(value: unknown): RoutingBudget {
  const material = exactRecord(value, BUDGET_KEYS, [], 'budget_invalid');
  const result = {} as Record<keyof RoutingBudget, number>;
  for (const key of BUDGET_KEYS) {
    const amount = ownValue(material, key);
    if (!Number.isSafeInteger(amount) || (amount as number) < 0) {
      throw new RoutingDomainContractError('budget_invalid');
    }
    result[key] = amount as number;
  }
  if (result.parallelismBudget > Math.max(1, result.workerBudget)) {
    throw new RoutingDomainContractError('budget_invalid');
  }
  return result;
}

function degradationFrom(value: unknown): RoutingDegradation {
  const material = exactRecord(value, ['strategy', 'evidenceRefs'], []);
  return {
    strategy: enumValue(ownValue(material, 'strategy'), [
      'none',
      'allow_optional_capability_loss',
      'rescope',
      'block',
    ]),
    evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
  };
}

function alternativesFrom(value: unknown): readonly RoutingAlternative[] {
  const alternatives = boundedArray(value, true).map(item => {
    const material = exactRecord(
      item,
      ['alternativeId', 'requestedOutcomeRefs', 'evidenceRefs'],
      [],
    );
    return {
      alternativeId: valueSafeId(ownValue(material, 'alternativeId')),
      requestedOutcomeRefs: refArray(ownValue(material, 'requestedOutcomeRefs'), false),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(alternatives.map(alternative => alternative.alternativeId));
  return alternatives;
}

function effectDecisionsFrom(
  value: unknown,
  requestedEffects: readonly string[],
  allowedEffects: readonly string[],
): readonly RoutingEffectDecision[] {
  const decisions = boundedArray(value, requestedEffects.length === 0).map(item => {
    const material = exactRecord(
      item,
      ['effectId', 'decision', 'decisionRef', 'evidenceRefs'],
      ['ownerRef'],
      'effect_contradiction',
    );
    return {
      effectId: valueSafeId(ownValue(material, 'effectId')),
      decision: enumValue(
        ownValue(material, 'decision'),
        ['allowed', 'denied'],
        'effect_contradiction',
      ),
      ownerRef: ownerRefFrom(ownValue(material, 'ownerRef')),
      decisionRef: valueSafeRef(ownValue(material, 'decisionRef')),
      evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
    };
  });
  assertUnique(decisions.map(decision => decision.effectId));
  const decisionAllowed = decisions
    .filter(decision => decision.decision === 'allowed')
    .map(decision => decision.effectId);
  if (
    decisions.length !== requestedEffects.length ||
    decisions.some(decision => !requestedEffects.includes(decision.effectId)) ||
    allowedEffects.some(effect => !requestedEffects.includes(effect)) ||
    !unorderedStringsEqual(allowedEffects, decisionAllowed)
  ) {
    throw new RoutingDomainContractError('effect_contradiction');
  }
  return decisions;
}

function acceptedCompositionFrom(value: unknown): AcceptedRoutingCompositionRef {
  const material = exactRecord(
    value,
    ['compositionRef', 'acceptanceRef', 'status'],
    [],
    'composition_unaccepted',
  );
  if (ownValue(material, 'status') !== 'accepted') {
    throw new RoutingDomainContractError('composition_unaccepted');
  }
  return {
    compositionRef: valueSafeRef(ownValue(material, 'compositionRef')),
    acceptanceRef: valueSafeRef(ownValue(material, 'acceptanceRef')),
    status: 'accepted',
  };
}

function effectiveContractVersionsFrom(value: unknown): EffectiveRoutingContractVersions {
  const material = exactRecord(value, ['candidate', 'effective'], [], 'contract_version_invalid');
  if (
    ownValue(material, 'candidate') !== ROUTING_CANDIDATE_CONTRACT_VERSION ||
    ownValue(material, 'effective') !== ROUTING_EFFECTIVE_CONTRACT_VERSION
  ) {
    throw new RoutingDomainContractError('contract_version_invalid');
  }
  return {
    candidate: ROUTING_CANDIDATE_CONTRACT_VERSION,
    effective: ROUTING_EFFECTIVE_CONTRACT_VERSION,
  };
}

function provenanceFrom(value: unknown): RoutingProvenance {
  const material = exactRecord(
    value,
    ['sourceRevision', 'producerRef', 'correlationRef', 'causationRefs', 'evidenceRefs'],
    [],
  );
  return {
    sourceRevision: valueSafeRef(ownValue(material, 'sourceRevision')),
    producerRef: valueSafeRef(ownValue(material, 'producerRef')),
    correlationRef: valueSafeRef(ownValue(material, 'correlationRef')),
    causationRefs: refArray(ownValue(material, 'causationRefs'), true),
    evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
  };
}

function assertSliceDependencies(slices: readonly RoutingSliceCandidate[]): void {
  const sliceIds = new Set(slices.map(slice => slice.sliceId));
  for (const slice of slices) {
    if (
      slice.dependsOnSliceIds.includes(slice.sliceId) ||
      slice.dependsOnSliceIds.some(dependency => !sliceIds.has(dependency))
    ) {
      throw new RoutingDomainContractError('dependency_missing');
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const byId = new Map(slices.map(slice => [slice.sliceId, slice]));
  const visit = (sliceId: string): void => {
    if (visiting.has(sliceId)) throw new RoutingDomainContractError('dependency_cycle');
    if (visited.has(sliceId)) return;
    visiting.add(sliceId);
    for (const dependency of byId.get(sliceId)?.dependsOnSliceIds ?? []) visit(dependency);
    visiting.delete(sliceId);
    visited.add(sliceId);
  };
  for (const slice of slices) visit(slice.sliceId);
}

function assertEnvelopeAssignments(
  slices: readonly RoutingSliceCandidate[],
  envelopes: readonly EffectiveRoutingEnvelope[],
): void {
  for (const slice of slices) {
    const envelope = envelopes.find(candidate => candidate.sliceRef === slice.sliceId);
    if (slice.state === 'activated') {
      if (!envelope) throw new RoutingDomainContractError('effective_envelope_count_invalid');
      assertEnvelopeMatchesCandidate(slice, envelope);
      continue;
    }
    if (envelope) {
      throw new RoutingDomainContractError(
        slice.state === 'unresolved'
          ? 'unresolved_slice_effect_claim'
          : 'effective_envelope_count_invalid',
      );
    }
  }
  if (envelopes.some(envelope => !slices.some(slice => slice.sliceId === envelope.sliceRef))) {
    throw new RoutingDomainContractError('effective_envelope_count_invalid');
  }
}

function assertEnvelopeMatchesCandidate(
  slice: RoutingSliceCandidate,
  envelope: EffectiveRoutingEnvelope,
): void {
  const selected = slice.modeSelection.selected;
  if (
    selected === undefined ||
    envelope.selectedMode !== selected ||
    envelope.coordinatorMode !== slice.coordinatorMode ||
    envelope.contractVersions.candidate !== slice.candidateContractVersion ||
    !unorderedStringsEqual(
      envelope.purposeRequirements.map(item => item.purpose),
      slice.purposeRequirements.map(item => item.purpose),
    ) ||
    !unorderedStringsEqual(
      envelope.workstreams.map(workstream => workstream.workstreamId),
      slice.workstreams.map(workstream => workstream.workstreamId),
    ) ||
    !slice.executionSurfaceCandidates.some(
      candidate => candidate.surfaceId === envelope.executionSurface.surfaceId,
    ) ||
    !requestsEqual(envelope.capabilityRequests, slice.capabilityRequests) ||
    !hintsEqual(envelope.modelProviderHints, slice.modelProviderHints) ||
    !unorderedStringsEqual(
      envelope.evidenceRequirements.map(item => item.tierId),
      slice.evidenceRequirements.map(item => item.tierId),
    ) ||
    !unorderedStringsEqual(envelope.requestedEffects, slice.requestedEffects) ||
    !patternGraphsEqual(envelope.patternGraph, slice.patternGraph)
  ) {
    throw new RoutingDomainContractError('material_invalid');
  }
  for (const key of BUDGET_KEYS) {
    if (envelope.budget[key] > slice.budget[key]) {
      throw new RoutingDomainContractError('budget_invalid');
    }
  }
  if (envelope.humanGates.length !== slice.humanGateRequirements.length) {
    throw new RoutingDomainContractError('material_invalid');
  }
  for (const requirement of slice.humanGateRequirements) {
    const decision = envelope.humanGates.find(item => item.gateRef === requirement.gateRef);
    if (!decision || (requirement.requirement === 'required' && decision.status !== 'accepted')) {
      throw new RoutingDomainContractError('material_invalid');
    }
  }
}

function requestsEqual(
  left: readonly RoutingCapabilityRequest[],
  right: readonly RoutingCapabilityRequest[],
): boolean {
  return (
    left.length === right.length &&
    left.every(item =>
      right.some(
        candidate =>
          candidate.capabilityId === item.capabilityId &&
          candidate.requirement === item.requirement,
      ),
    )
  );
}

function hintsEqual(
  left: readonly RoutingModelProviderHint[],
  right: readonly RoutingModelProviderHint[],
): boolean {
  return (
    left.length === right.length &&
    left.every(item =>
      right.some(
        candidate =>
          candidate.hintKind === item.hintKind &&
          candidate.hintRef === item.hintRef &&
          candidate.requirement === item.requirement,
      ),
    )
  );
}

function patternGraphsEqual(left: RoutingPatternGraph, right: RoutingPatternGraph): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function ownerRefFrom(value: unknown): string {
  try {
    return valueSafeRef(value);
  } catch {
    throw new RoutingDomainContractError('owner_ref_missing');
  }
}

function evidenceRefsFrom(value: unknown): readonly string[] {
  try {
    return refArray(value, false);
  } catch (error) {
    if (
      Array.isArray(value) &&
      Reflect.getPrototypeOf(value) === Array.prototype &&
      value.length === 0
    ) {
      throw new RoutingDomainContractError('evidence_empty');
    }
    throw error;
  }
}

function valueSafeId(value: unknown): string {
  return valueSafeString(value, MAX_ID_LENGTH, 'id_invalid');
}

function valueSafeRef(value: unknown): string {
  return valueSafeString(value, MAX_REF_LENGTH, 'ref_invalid');
}

function valueSafeString(
  value: unknown,
  maximumLength: number,
  reason: 'id_invalid' | 'ref_invalid',
): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > maximumLength ||
    !VALUE_SAFE_MATERIAL.test(value) ||
    value.startsWith('/') ||
    value.split('/').some(segment => segment === '.' || segment === '..') ||
    /^(?:bearer|basic):/i.test(value)
  ) {
    throw new RoutingDomainContractError(reason);
  }
  return value;
}

function boundedArray(value: unknown, allowEmpty: boolean): readonly unknown[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    (!allowEmpty && value.length === 0) ||
    value.length > MAX_LIST_ITEMS
  ) {
    throw new RoutingDomainContractError('material_invalid');
  }
  return [...value];
}

function stringArray(
  value: unknown,
  allowEmpty: boolean,
  reason: RoutingDomainContractErrorReason,
): readonly string[] {
  let values: readonly unknown[];
  try {
    values = boundedArray(value, allowEmpty);
  } catch {
    throw new RoutingDomainContractError(reason);
  }
  if (values.some(item => typeof item !== 'string' || item.length === 0)) {
    throw new RoutingDomainContractError(reason);
  }
  const strings = values as readonly string[];
  assertUnique(strings, reason);
  return [...strings];
}

function refArray(value: unknown, allowEmpty: boolean): readonly string[] {
  const values = boundedArray(value, allowEmpty).map(item => valueSafeRef(item));
  assertUnique(values);
  return values;
}

function idArray(value: unknown, allowEmpty: boolean): readonly string[] {
  const values = boundedArray(value, allowEmpty).map(item => valueSafeId(item));
  assertUnique(values);
  return values;
}

function enumArray<T extends string>(
  value: unknown,
  allowed: readonly T[],
  allowEmpty: boolean,
  reason: RoutingDomainContractErrorReason,
): readonly T[] {
  const values = boundedArray(value, allowEmpty).map(item => enumValue(item, allowed, reason));
  assertUnique(values);
  return values;
}

function enumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
  reason: RoutingDomainContractErrorReason = 'material_invalid',
): T {
  if (typeof value !== 'string' || !allowed.some(candidate => candidate === value)) {
    throw new RoutingDomainContractError(reason);
  }
  return value as T;
}

function exactRecord<K extends string>(
  value: unknown,
  requiredKeys: readonly K[],
  optionalKeys: readonly string[],
  reason: RoutingDomainContractErrorReason = 'material_invalid',
): Record<PropertyKey, unknown> {
  if (!isPlainRecord(value)) throw new RoutingDomainContractError(reason);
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
    throw new RoutingDomainContractError(reason);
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
  if (!descriptor || !('value' in descriptor)) return undefined;
  return descriptor.value;
}

function assertUnique(
  values: readonly string[],
  reason: RoutingDomainContractErrorReason = 'duplicate_id',
): void {
  if (new Set(values).size !== values.length) {
    throw new RoutingDomainContractError(reason);
  }
}

function orderedStringsEqual(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function unorderedStringsEqual(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every(value => right.includes(value));
}

function assertNoReplayableAuthorityMaterial(value: unknown): void {
  type ScanFrame =
    | { readonly phase: 'enter'; readonly value: unknown; readonly depth: number }
    | { readonly phase: 'exit'; readonly value: object; readonly depth: number };

  try {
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
      if (frame.depth > MAX_AUTHORITY_SCAN_DEPTH) {
        throw new RoutingDomainContractError('material_invalid');
      }
      if (active.has(candidate)) throw new RoutingDomainContractError('material_invalid');
      if (completed.has(candidate)) continue;

      const prototype = Reflect.getPrototypeOf(candidate);
      if (prototype !== Object.prototype && prototype !== Array.prototype) {
        throw new RoutingDomainContractError('material_invalid');
      }

      active.add(candidate);
      stack.push({ phase: 'exit', value: candidate, depth: frame.depth });
      const keys = Reflect.ownKeys(candidate);
      visitedEntries += 1 + keys.length;
      if (visitedEntries > MAX_AUTHORITY_SCAN_ENTRIES) {
        throw new RoutingDomainContractError('material_invalid');
      }

      for (let index = keys.length - 1; index >= 0; index -= 1) {
        const key = keys[index];
        if (typeof key !== 'string') {
          throw new RoutingDomainContractError('material_invalid');
        }
        if (REPLAYABLE_AUTHORITY_KEYS.has(key.replaceAll('_', '').toLowerCase())) {
          throw new RoutingDomainContractError('replayable_authority_material');
        }
        const descriptor = Reflect.getOwnPropertyDescriptor(candidate, key);
        if (!descriptor || !('value' in descriptor)) {
          throw new RoutingDomainContractError('material_invalid');
        }
        stack.push({ phase: 'enter', value: descriptor.value, depth: frame.depth + 1 });
      }
    }
  } catch (error) {
    throw normalizedContractError(error);
  }
}

function normalizedContractError(error: unknown): RoutingDomainContractError {
  return error instanceof RoutingDomainContractError
    ? error
    : new RoutingDomainContractError('material_invalid');
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) deepFreeze(descriptor.value);
  }
  return Object.freeze(value);
}
