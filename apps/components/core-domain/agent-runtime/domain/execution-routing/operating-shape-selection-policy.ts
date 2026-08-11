import type { RoutingExecutionMode, RoutingUnresolvedOutcome } from './routing-vocabulary.js';

const MAX_REF_LENGTH = 256;
const MAX_LIST_ITEMS = 64;
const MAX_CONTRIBUTION_COUNT = 64;
const MAX_ITERATION_COUNT = 10_000;
const MAX_EXPECTED_REVISION = 2_147_483_647;
const MAX_MATERIAL_SCAN_DEPTH = 64;
const MAX_MATERIAL_SCAN_ENTRIES = 4_096;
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

export const OPERATING_SHAPE_PRECEDENCE = Object.freeze([
  'session_control',
  'orchestration',
  'loop',
  'single_task',
  'investigation',
  'communication',
] as const satisfies readonly RoutingExecutionMode[]);

export const SESSION_CONTROL_ACTIONS = Object.freeze([
  'observe',
  'pause',
  'resume',
  'cancel',
  'retry',
  'recover',
  'transfer',
  'archive',
] as const);

export type SessionControlAction = (typeof SESSION_CONTROL_ACTIONS)[number];

export const OPERATING_SHAPE_MISSING_CONTEXT_KINDS = Object.freeze([
  'session_ref',
  'expected_revision',
  'aggregation_requirement',
  'dependency_shape',
  'bounded_iteration_count',
  'stop_condition',
  'primary_task_boundary',
  'output_contract',
  'mutation_intent',
  'executable_mutation_shape',
  'direct_response_requirements',
  'eligible_operating_shape',
] as const);

export type OperatingShapeMissingContextKind =
  (typeof OPERATING_SHAPE_MISSING_CONTEXT_KINDS)[number];

export type OperatingShapeSelectionErrorReason =
  | 'material_invalid'
  | 'ref_invalid'
  | 'duplicate_ref'
  | 'evidence_empty'
  | 'count_invalid'
  | 'revision_invalid'
  | 'action_invalid'
  | 'replayable_authority_material';

export class OperatingShapeSelectionError extends Error {
  readonly name = 'OperatingShapeSelectionError';
  readonly wouldBlock = true;

  constructor(readonly reason: OperatingShapeSelectionErrorReason) {
    super(`operating-shape selection blocked: ${reason}`);
  }
}

export interface SessionControlShapeFacts {
  readonly requestedActions: readonly SessionControlAction[];
  readonly sessionRef?: string;
  readonly expectedRevision?: number;
  readonly evidenceRefs: readonly string[];
}

export interface CollaborationShapeFacts {
  readonly assignmentCount: number;
  readonly specialistCount: number;
  readonly independentValidatorCount: number;
  readonly branchCount: number;
  readonly leadCount: number;
  readonly aggregationRequirement: 'required' | 'not_required' | 'unknown';
  readonly dependencyShapeRef?: string;
  readonly evidenceRefs: readonly string[];
}

export interface IterationShapeFacts {
  readonly checkpointed: boolean;
  readonly iterative: boolean;
  readonly multiPhase: boolean;
  readonly boundedPhaseCount?: number;
  readonly boundedRevisionCount?: number;
  readonly stopConditionRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export interface BoundedTaskShapeFacts {
  readonly primaryTaskBoundaryRef?: string;
  readonly outputContractRef?: string;
  readonly evidenceRefs: readonly string[];
}

export interface InspectionShapeFacts {
  readonly evidenceBacked: boolean;
  readonly mutationIntent: 'none' | 'requested' | 'unknown';
  readonly evidenceRefs: readonly string[];
}

export interface DirectResponseShapeFacts {
  readonly eligible: boolean;
  readonly requiresExecutionState: boolean;
  readonly requiresEffect: boolean;
  readonly evidenceRefs: readonly string[];
}

export interface OperatingShapeSelectionInput {
  readonly sessionControl: SessionControlShapeFacts;
  readonly collaboration: CollaborationShapeFacts;
  readonly iteration: IterationShapeFacts;
  readonly boundedTask: BoundedTaskShapeFacts;
  readonly inspection: InspectionShapeFacts;
  readonly directResponse: DirectResponseShapeFacts;
}

export interface OperatingShapeCandidate {
  readonly mode: RoutingExecutionMode;
  readonly status: 'complete' | 'missing_context';
  readonly selectionEvidenceRefs: readonly string[];
  readonly missingContextKinds: readonly OperatingShapeMissingContextKind[];
}

interface OperatingShapeSelectionBase {
  readonly candidates: readonly OperatingShapeCandidate[];
  readonly authorityEffect: 'none';
}

export interface ResolvedOperatingShapeSelection extends OperatingShapeSelectionBase {
  readonly status: 'resolved';
  readonly recommendedCandidate: RoutingExecutionMode;
  readonly alternatives: readonly RoutingExecutionMode[];
}

export interface UnresolvedOperatingShapeSelection extends OperatingShapeSelectionBase {
  readonly status: 'unresolved';
  readonly unresolvedOutcome: Extract<
    RoutingUnresolvedOutcome,
    'require_context' | 'rescope' | 'block'
  >;
  readonly missingContextKinds: readonly OperatingShapeMissingContextKind[];
}

export type OperatingShapeSelection =
  | ResolvedOperatingShapeSelection
  | UnresolvedOperatingShapeSelection;

interface ValidatedOperatingShapeFacts {
  readonly sessionControl: SessionControlShapeFacts;
  readonly collaboration: CollaborationShapeFacts;
  readonly iteration: IterationShapeFacts;
  readonly boundedTask: BoundedTaskShapeFacts;
  readonly inspection: InspectionShapeFacts;
  readonly directResponse: DirectResponseShapeFacts;
}

export function selectOperatingShape(input: unknown): OperatingShapeSelection {
  try {
    assertValueSafeMaterial(input);
    const facts = operatingShapeFactsFrom(input);
    return deepFreeze(selectionFrom(facts));
  } catch (error) {
    throw normalizedSelectionError(error);
  }
}

function selectionFrom(facts: ValidatedOperatingShapeFacts): OperatingShapeSelection {
  const candidates = candidatesFrom(facts);
  const firstIncompleteIndex = candidates.findIndex(
    candidate => candidate.status === 'missing_context',
  );
  const firstCompleteIndex = candidates.findIndex(candidate => candidate.status === 'complete');

  if (
    firstIncompleteIndex >= 0 &&
    (firstCompleteIndex < 0 || firstIncompleteIndex < firstCompleteIndex)
  ) {
    const unresolvedCandidate = candidates[firstIncompleteIndex];
    if (!unresolvedCandidate) throw new OperatingShapeSelectionError('material_invalid');
    return {
      status: 'unresolved',
      candidates,
      unresolvedOutcome: 'require_context',
      missingContextKinds: unresolvedCandidate.missingContextKinds,
      authorityEffect: 'none',
    };
  }

  const completeCandidates = candidates.filter(candidate => candidate.status === 'complete');
  const recommended = completeCandidates[0];
  if (recommended) {
    return {
      status: 'resolved',
      candidates: completeCandidates,
      recommendedCandidate: recommended.mode,
      alternatives: completeCandidates.slice(1).map(candidate => candidate.mode),
      authorityEffect: 'none',
    };
  }

  const unresolved = unresolvedWithoutCandidate(facts);
  return {
    status: 'unresolved',
    candidates,
    unresolvedOutcome: unresolved.outcome,
    missingContextKinds: unresolved.missingContextKinds,
    authorityEffect: 'none',
  };
}

function candidatesFrom(facts: ValidatedOperatingShapeFacts): OperatingShapeCandidate[] {
  const candidates: OperatingShapeCandidate[] = [];

  if (facts.sessionControl.requestedActions.length > 0) {
    const missingContextKinds: OperatingShapeMissingContextKind[] = [];
    if (!facts.sessionControl.sessionRef) missingContextKinds.push('session_ref');
    if (
      facts.sessionControl.requestedActions.some(action => action !== 'observe') &&
      facts.sessionControl.expectedRevision === undefined
    ) {
      missingContextKinds.push('expected_revision');
    }
    candidates.push(
      candidate('session_control', facts.sessionControl.evidenceRefs, missingContextKinds),
    );
  }

  const contributionCount = totalContributionCount(facts.collaboration);
  if (contributionCount > 1 && facts.collaboration.aggregationRequirement !== 'not_required') {
    const missingContextKinds: OperatingShapeMissingContextKind[] = [];
    if (facts.collaboration.aggregationRequirement === 'unknown') {
      missingContextKinds.push('aggregation_requirement');
    } else if (!facts.collaboration.dependencyShapeRef) {
      missingContextKinds.push('dependency_shape');
    }
    candidates.push(
      candidate('orchestration', facts.collaboration.evidenceRefs, missingContextKinds),
    );
  }

  if (hasIterationSignal(facts.iteration)) {
    const missingContextKinds: OperatingShapeMissingContextKind[] = [];
    if (
      facts.iteration.boundedPhaseCount === undefined &&
      facts.iteration.boundedRevisionCount === undefined
    ) {
      missingContextKinds.push('bounded_iteration_count');
    }
    if (facts.iteration.stopConditionRefs.length === 0) {
      missingContextKinds.push('stop_condition');
    }
    candidates.push(candidate('loop', facts.iteration.evidenceRefs, missingContextKinds));
  }

  if (hasBoundedTaskSignal(facts.boundedTask)) {
    const missingContextKinds: OperatingShapeMissingContextKind[] = [];
    if (!facts.boundedTask.primaryTaskBoundaryRef) {
      missingContextKinds.push('primary_task_boundary');
    }
    if (!facts.boundedTask.outputContractRef) missingContextKinds.push('output_contract');
    candidates.push(candidate('single_task', facts.boundedTask.evidenceRefs, missingContextKinds));
  }

  if (facts.inspection.evidenceBacked && facts.inspection.mutationIntent !== 'requested') {
    candidates.push(
      candidate(
        'investigation',
        facts.inspection.evidenceRefs,
        facts.inspection.mutationIntent === 'unknown' ? ['mutation_intent'] : [],
      ),
    );
  }

  if (isCommunicationEligible(facts)) {
    candidates.push(candidate('communication', facts.directResponse.evidenceRefs, []));
  }

  return candidates;
}

function candidate(
  mode: RoutingExecutionMode,
  selectionEvidenceRefs: readonly string[],
  missingContextKinds: readonly OperatingShapeMissingContextKind[],
): OperatingShapeCandidate {
  return {
    mode,
    status: missingContextKinds.length === 0 ? 'complete' : 'missing_context',
    selectionEvidenceRefs: [...selectionEvidenceRefs],
    missingContextKinds: [...missingContextKinds],
  };
}

function unresolvedWithoutCandidate(facts: ValidatedOperatingShapeFacts): {
  readonly outcome: 'rescope' | 'block';
  readonly missingContextKinds: readonly OperatingShapeMissingContextKind[];
} {
  if (facts.inspection.mutationIntent === 'requested') {
    return { outcome: 'rescope', missingContextKinds: ['executable_mutation_shape'] };
  }
  if (
    facts.directResponse.eligible &&
    (facts.directResponse.requiresExecutionState || facts.directResponse.requiresEffect)
  ) {
    return { outcome: 'rescope', missingContextKinds: ['direct_response_requirements'] };
  }
  return { outcome: 'block', missingContextKinds: ['eligible_operating_shape'] };
}

function isCommunicationEligible(facts: ValidatedOperatingShapeFacts): boolean {
  return (
    facts.directResponse.eligible &&
    !facts.directResponse.requiresExecutionState &&
    !facts.directResponse.requiresEffect &&
    facts.sessionControl.requestedActions.length === 0 &&
    !facts.sessionControl.sessionRef &&
    facts.sessionControl.expectedRevision === undefined &&
    totalContributionCount(facts.collaboration) === 0 &&
    facts.collaboration.aggregationRequirement === 'not_required' &&
    !facts.collaboration.dependencyShapeRef &&
    !hasAnyIterationMaterial(facts.iteration) &&
    !hasBoundedTaskSignal(facts.boundedTask) &&
    !facts.inspection.evidenceBacked &&
    facts.inspection.mutationIntent === 'none'
  );
}

function hasIterationSignal(facts: IterationShapeFacts): boolean {
  return facts.checkpointed || facts.iterative || facts.multiPhase;
}

function hasAnyIterationMaterial(facts: IterationShapeFacts): boolean {
  return (
    hasIterationSignal(facts) ||
    facts.boundedPhaseCount !== undefined ||
    facts.boundedRevisionCount !== undefined ||
    facts.stopConditionRefs.length > 0
  );
}

function hasBoundedTaskSignal(facts: BoundedTaskShapeFacts): boolean {
  return facts.primaryTaskBoundaryRef !== undefined || facts.outputContractRef !== undefined;
}

function totalContributionCount(facts: CollaborationShapeFacts): number {
  return (
    facts.assignmentCount +
    facts.specialistCount +
    facts.independentValidatorCount +
    facts.branchCount +
    facts.leadCount
  );
}

function operatingShapeFactsFrom(input: unknown): ValidatedOperatingShapeFacts {
  const material = exactRecord(
    input,
    ['sessionControl', 'collaboration', 'iteration', 'boundedTask', 'inspection', 'directResponse'],
    [],
  );
  return {
    sessionControl: sessionControlFactsFrom(ownValue(material, 'sessionControl')),
    collaboration: collaborationFactsFrom(ownValue(material, 'collaboration')),
    iteration: iterationFactsFrom(ownValue(material, 'iteration')),
    boundedTask: boundedTaskFactsFrom(ownValue(material, 'boundedTask')),
    inspection: inspectionFactsFrom(ownValue(material, 'inspection')),
    directResponse: directResponseFactsFrom(ownValue(material, 'directResponse')),
  };
}

function sessionControlFactsFrom(value: unknown): SessionControlShapeFacts {
  const material = exactRecord(
    value,
    ['requestedActions', 'evidenceRefs'],
    ['sessionRef', 'expectedRevision'],
  );
  const requestedActions = enumArray(
    ownValue(material, 'requestedActions'),
    SESSION_CONTROL_ACTIONS,
    true,
    'action_invalid',
  );
  const evidenceRefs = evidenceRefsFrom(ownValue(material, 'evidenceRefs'));
  const sessionRef = optionalRef(ownValue(material, 'sessionRef'));
  const expectedRevision = optionalBoundedInteger(
    ownValue(material, 'expectedRevision'),
    MAX_EXPECTED_REVISION,
    'revision_invalid',
  );
  requirePositiveEvidence(
    requestedActions.length > 0 || sessionRef !== undefined || expectedRevision !== undefined,
    evidenceRefs,
  );
  return {
    requestedActions,
    ...(sessionRef ? { sessionRef } : {}),
    ...(expectedRevision !== undefined ? { expectedRevision } : {}),
    evidenceRefs,
  };
}

function collaborationFactsFrom(value: unknown): CollaborationShapeFacts {
  const material = exactRecord(
    value,
    [
      'assignmentCount',
      'specialistCount',
      'independentValidatorCount',
      'branchCount',
      'leadCount',
      'aggregationRequirement',
      'evidenceRefs',
    ],
    ['dependencyShapeRef'],
  );
  const facts = {
    assignmentCount: boundedInteger(
      ownValue(material, 'assignmentCount'),
      MAX_CONTRIBUTION_COUNT,
      'count_invalid',
    ),
    specialistCount: boundedInteger(
      ownValue(material, 'specialistCount'),
      MAX_CONTRIBUTION_COUNT,
      'count_invalid',
    ),
    independentValidatorCount: boundedInteger(
      ownValue(material, 'independentValidatorCount'),
      MAX_CONTRIBUTION_COUNT,
      'count_invalid',
    ),
    branchCount: boundedInteger(
      ownValue(material, 'branchCount'),
      MAX_CONTRIBUTION_COUNT,
      'count_invalid',
    ),
    leadCount: boundedInteger(
      ownValue(material, 'leadCount'),
      MAX_CONTRIBUTION_COUNT,
      'count_invalid',
    ),
    aggregationRequirement: enumValue(ownValue(material, 'aggregationRequirement'), [
      'required',
      'not_required',
      'unknown',
    ] as const),
    dependencyShapeRef: optionalRef(ownValue(material, 'dependencyShapeRef')),
    evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
  };
  requirePositiveEvidence(
    totalContributionCount(facts) > 0 ||
      facts.aggregationRequirement !== 'not_required' ||
      facts.dependencyShapeRef !== undefined,
    facts.evidenceRefs,
  );
  return {
    assignmentCount: facts.assignmentCount,
    specialistCount: facts.specialistCount,
    independentValidatorCount: facts.independentValidatorCount,
    branchCount: facts.branchCount,
    leadCount: facts.leadCount,
    aggregationRequirement: facts.aggregationRequirement,
    ...(facts.dependencyShapeRef ? { dependencyShapeRef: facts.dependencyShapeRef } : {}),
    evidenceRefs: facts.evidenceRefs,
  };
}

function iterationFactsFrom(value: unknown): IterationShapeFacts {
  const material = exactRecord(
    value,
    ['checkpointed', 'iterative', 'multiPhase', 'stopConditionRefs', 'evidenceRefs'],
    ['boundedPhaseCount', 'boundedRevisionCount'],
  );
  const facts = {
    checkpointed: booleanValue(ownValue(material, 'checkpointed')),
    iterative: booleanValue(ownValue(material, 'iterative')),
    multiPhase: booleanValue(ownValue(material, 'multiPhase')),
    boundedPhaseCount: optionalBoundedPositiveInteger(
      ownValue(material, 'boundedPhaseCount'),
      MAX_ITERATION_COUNT,
    ),
    boundedRevisionCount: optionalBoundedPositiveInteger(
      ownValue(material, 'boundedRevisionCount'),
      MAX_ITERATION_COUNT,
    ),
    stopConditionRefs: refArray(ownValue(material, 'stopConditionRefs'), true),
    evidenceRefs: evidenceRefsFrom(ownValue(material, 'evidenceRefs')),
  };
  requirePositiveEvidence(hasAnyIterationMaterial(facts), facts.evidenceRefs);
  return {
    checkpointed: facts.checkpointed,
    iterative: facts.iterative,
    multiPhase: facts.multiPhase,
    ...(facts.boundedPhaseCount !== undefined
      ? { boundedPhaseCount: facts.boundedPhaseCount }
      : {}),
    ...(facts.boundedRevisionCount !== undefined
      ? { boundedRevisionCount: facts.boundedRevisionCount }
      : {}),
    stopConditionRefs: facts.stopConditionRefs,
    evidenceRefs: facts.evidenceRefs,
  };
}

function boundedTaskFactsFrom(value: unknown): BoundedTaskShapeFacts {
  const material = exactRecord(
    value,
    ['evidenceRefs'],
    ['primaryTaskBoundaryRef', 'outputContractRef'],
  );
  const primaryTaskBoundaryRef = optionalRef(ownValue(material, 'primaryTaskBoundaryRef'));
  const outputContractRef = optionalRef(ownValue(material, 'outputContractRef'));
  const evidenceRefs = evidenceRefsFrom(ownValue(material, 'evidenceRefs'));
  requirePositiveEvidence(
    primaryTaskBoundaryRef !== undefined || outputContractRef !== undefined,
    evidenceRefs,
  );
  return {
    ...(primaryTaskBoundaryRef ? { primaryTaskBoundaryRef } : {}),
    ...(outputContractRef ? { outputContractRef } : {}),
    evidenceRefs,
  };
}

function inspectionFactsFrom(value: unknown): InspectionShapeFacts {
  const material = exactRecord(value, ['evidenceBacked', 'mutationIntent', 'evidenceRefs'], []);
  const evidenceBacked = booleanValue(ownValue(material, 'evidenceBacked'));
  const mutationIntent = enumValue(ownValue(material, 'mutationIntent'), [
    'none',
    'requested',
    'unknown',
  ] as const);
  const evidenceRefs = evidenceRefsFrom(ownValue(material, 'evidenceRefs'));
  requirePositiveEvidence(evidenceBacked || mutationIntent !== 'none', evidenceRefs);
  return { evidenceBacked, mutationIntent, evidenceRefs };
}

function directResponseFactsFrom(value: unknown): DirectResponseShapeFacts {
  const material = exactRecord(
    value,
    ['eligible', 'requiresExecutionState', 'requiresEffect', 'evidenceRefs'],
    [],
  );
  const eligible = booleanValue(ownValue(material, 'eligible'));
  const requiresExecutionState = booleanValue(ownValue(material, 'requiresExecutionState'));
  const requiresEffect = booleanValue(ownValue(material, 'requiresEffect'));
  const evidenceRefs = evidenceRefsFrom(ownValue(material, 'evidenceRefs'));
  requirePositiveEvidence(eligible || requiresExecutionState || requiresEffect, evidenceRefs);
  return { eligible, requiresExecutionState, requiresEffect, evidenceRefs };
}

function exactRecord<K extends string>(
  value: unknown,
  requiredKeys: readonly K[],
  optionalKeys: readonly string[],
): Record<PropertyKey, unknown> {
  if (!isPlainRecord(value)) throw new OperatingShapeSelectionError('material_invalid');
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
    throw new OperatingShapeSelectionError('material_invalid');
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

function booleanValue(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new OperatingShapeSelectionError('material_invalid');
  return value;
}

function boundedInteger(
  value: unknown,
  maximum: number,
  reason: OperatingShapeSelectionErrorReason,
): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0 || (value as number) > maximum) {
    throw new OperatingShapeSelectionError(reason);
  }
  return value as number;
}

function optionalBoundedInteger(
  value: unknown,
  maximum: number,
  reason: OperatingShapeSelectionErrorReason,
): number | undefined {
  return value === undefined ? undefined : boundedInteger(value, maximum, reason);
}

function optionalBoundedPositiveInteger(value: unknown, maximum: number): number | undefined {
  if (value === undefined) return undefined;
  const result = boundedInteger(value, maximum, 'count_invalid');
  if (result === 0) throw new OperatingShapeSelectionError('count_invalid');
  return result;
}

function optionalRef(value: unknown): string | undefined {
  return value === undefined ? undefined : valueSafeRef(value);
}

function valueSafeRef(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > MAX_REF_LENGTH ||
    !VALUE_SAFE_REF.test(value)
  ) {
    throw new OperatingShapeSelectionError('ref_invalid');
  }
  return value;
}

function evidenceRefsFrom(value: unknown): readonly string[] {
  return refArray(value, true);
}

function refArray(value: unknown, allowEmpty: boolean): readonly string[] {
  const values = boundedArray(value, allowEmpty).map(item => valueSafeRef(item));
  if (new Set(values).size !== values.length) {
    throw new OperatingShapeSelectionError('duplicate_ref');
  }
  return values;
}

function boundedArray(value: unknown, allowEmpty: boolean): readonly unknown[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    (!allowEmpty && value.length === 0) ||
    value.length > MAX_LIST_ITEMS ||
    !hasOnlyDenseCanonicalArrayKeys(value)
  ) {
    throw new OperatingShapeSelectionError('material_invalid');
  }
  return [...value];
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

function enumArray<T extends string>(
  value: unknown,
  allowed: readonly T[],
  allowEmpty: boolean,
  reason: OperatingShapeSelectionErrorReason,
): readonly T[] {
  const values = boundedArray(value, allowEmpty).map(item => enumValue(item, allowed, reason));
  if (new Set(values).size !== values.length) {
    throw new OperatingShapeSelectionError(reason);
  }
  return values;
}

function enumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
  reason: OperatingShapeSelectionErrorReason = 'material_invalid',
): T {
  if (typeof value !== 'string' || !allowed.some(candidate => candidate === value)) {
    throw new OperatingShapeSelectionError(reason);
  }
  return value as T;
}

function requirePositiveEvidence(
  hasPositiveSignal: boolean,
  evidenceRefs: readonly string[],
): void {
  if (hasPositiveSignal && evidenceRefs.length === 0) {
    throw new OperatingShapeSelectionError('evidence_empty');
  }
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
      throw new OperatingShapeSelectionError('material_invalid');
    }
    if (active.has(candidate)) throw new OperatingShapeSelectionError('material_invalid');
    if (completed.has(candidate)) continue;

    const prototype = Reflect.getPrototypeOf(candidate);
    if (prototype !== Object.prototype && prototype !== Array.prototype) {
      throw new OperatingShapeSelectionError('material_invalid');
    }

    active.add(candidate);
    stack.push({ phase: 'exit', value: candidate, depth: frame.depth });
    const keys = Reflect.ownKeys(candidate);
    visitedEntries += 1 + keys.length;
    if (visitedEntries > MAX_MATERIAL_SCAN_ENTRIES) {
      throw new OperatingShapeSelectionError('material_invalid');
    }

    for (let index = keys.length - 1; index >= 0; index -= 1) {
      const key = keys[index];
      if (typeof key !== 'string') {
        throw new OperatingShapeSelectionError('material_invalid');
      }
      if (REPLAYABLE_AUTHORITY_KEYS.has(key.replaceAll('_', '').toLowerCase())) {
        throw new OperatingShapeSelectionError('replayable_authority_material');
      }
      const descriptor = Reflect.getOwnPropertyDescriptor(candidate, key);
      if (!descriptor || !('value' in descriptor)) {
        throw new OperatingShapeSelectionError('material_invalid');
      }
      stack.push({ phase: 'enter', value: descriptor.value, depth: frame.depth + 1 });
    }
  }
}

function normalizedSelectionError(error: unknown): OperatingShapeSelectionError {
  return error instanceof OperatingShapeSelectionError
    ? error
    : new OperatingShapeSelectionError('material_invalid');
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) deepFreeze(descriptor.value);
  }
  return Object.freeze(value);
}
