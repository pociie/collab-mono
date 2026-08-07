import type { RoutingUnresolvedOutcome } from './routing-vocabulary.js';

const MAX_REF_LENGTH = 256;
const MAX_OUTCOME_COUNT = 32;
const MAX_REF_LIST_ITEMS = 64;
const MAX_MATERIAL_SCAN_DEPTH = 32;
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

export const REQUEST_SLICE_BOUNDARY_STATES = Object.freeze([
  'single_requested_outcome',
  'mixed_bounded_outcomes',
  'unbounded',
] as const);

export type RequestSliceBoundaryState = (typeof REQUEST_SLICE_BOUNDARY_STATES)[number];

export const REQUEST_SLICE_DEPENDENCY_STATES = Object.freeze([
  'root',
  'resolved',
  'unknown',
] as const);

export type RequestSliceDependencyState = (typeof REQUEST_SLICE_DEPENDENCY_STATES)[number];

export const REQUEST_SLICE_MISSING_CONTEXT_KINDS = Object.freeze([
  'bounded_outcomes',
  'dependency_shape',
] as const);

export type RequestSliceMissingContextKind = (typeof REQUEST_SLICE_MISSING_CONTEXT_KINDS)[number];

export type RequestSliceDecompositionErrorReason =
  | 'material_invalid'
  | 'ref_invalid'
  | 'duplicate_ref'
  | 'dependency_missing'
  | 'dependency_cycle'
  | 'replayable_authority_material';

export class RequestSliceDecompositionError extends Error {
  readonly name = 'RequestSliceDecompositionError';
  readonly wouldBlock = true;

  constructor(readonly reason: RequestSliceDecompositionErrorReason) {
    super(`request-slice decomposition blocked: ${reason}`);
  }
}

export interface RequestSliceOutcomeFact {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly dependencyState: RequestSliceDependencyState;
  readonly dependsOnOutcomeRefs: readonly string[];
  readonly alternativeOutcomeRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export interface RequestSliceDecompositionInput {
  readonly requestRef: string;
  readonly planRef: string;
  readonly boundaryState: RequestSliceBoundaryState;
  readonly outcomes: readonly RequestSliceOutcomeFact[];
  readonly evidenceRefs: readonly string[];
}

export interface RequestSliceEvidenceAttribution {
  readonly requestEvidenceRefs: readonly string[];
  readonly outcomeEvidenceRefs: readonly string[];
}

export interface DecomposedRequestSlice {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly boundaryState: 'single_requested_outcome';
  readonly dependsOnSliceRefs: readonly string[];
  readonly alternativeSliceRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
  readonly evidenceAttribution: RequestSliceEvidenceAttribution;
  readonly state: 'candidate';
  readonly authorityEffect: 'none';
}

interface RequestSliceDecompositionBase {
  readonly planRef: string;
  readonly requestRef: string;
  readonly slices: readonly DecomposedRequestSlice[];
  readonly authorityEffect: 'none';
}

export interface ResolvedRequestSliceDecomposition extends RequestSliceDecompositionBase {
  readonly status: 'resolved';
}

export interface UnresolvedRequestSliceDecomposition extends RequestSliceDecompositionBase {
  readonly status: 'unresolved';
  readonly missingContextKinds?: readonly RequestSliceMissingContextKind[];
  readonly unresolvedOutcome: Extract<
    RoutingUnresolvedOutcome,
    'require_context' | 'rescope' | 'block'
  >;
}

export type RequestSliceDecomposition =
  | ResolvedRequestSliceDecomposition
  | UnresolvedRequestSliceDecomposition;

interface ValidatedRequestSliceFacts {
  readonly requestRef: string;
  readonly planRef: string;
  readonly boundaryState: RequestSliceBoundaryState;
  readonly outcomes: readonly RequestSliceOutcomeFact[];
  readonly evidenceRefs: readonly string[];
}

export function decomposeRequestSlices(input: unknown): RequestSliceDecomposition {
  try {
    assertValueSafeMaterial(input);
    const facts = requestSliceFactsFrom(input);
    const orderedOutcomes = validateAndOrderOutcomes(facts);
    return deepFreeze(decompositionFrom(facts, orderedOutcomes));
  } catch (error) {
    throw normalizedDecompositionError(error);
  }
}

function decompositionFrom(
  facts: ValidatedRequestSliceFacts,
  orderedOutcomes: readonly RequestSliceOutcomeFact[],
): RequestSliceDecomposition {
  if (facts.boundaryState === 'unbounded') {
    return unresolved(facts, 'rescope', ['bounded_outcomes']);
  }

  if (hasDependencyAlternativeContradiction(facts.outcomes)) {
    return unresolved(facts, 'block');
  }

  if (facts.outcomes.some(outcome => outcome.dependencyState === 'unknown')) {
    return unresolved(facts, 'require_context', ['dependency_shape']);
  }

  const sliceRefByOutcomeRef = new Map(
    facts.outcomes.map(outcome => [outcome.boundedOutcomeRef, outcome.sliceRef] as const),
  );
  const requestEvidenceRefs = sortedValues(facts.evidenceRefs);
  const slices = orderedOutcomes.map(outcome => {
    const outcomeEvidenceRefs = sortedValues(outcome.evidenceRefs);
    return {
      sliceRef: outcome.sliceRef,
      boundedOutcomeRef: outcome.boundedOutcomeRef,
      boundaryState: 'single_requested_outcome' as const,
      dependsOnSliceRefs: mappedSortedRefs(outcome.dependsOnOutcomeRefs, sliceRefByOutcomeRef),
      alternativeSliceRefs: mappedSortedRefs(outcome.alternativeOutcomeRefs, sliceRefByOutcomeRef),
      evidenceRefs: sortedValues([...requestEvidenceRefs, ...outcomeEvidenceRefs]),
      evidenceAttribution: {
        requestEvidenceRefs: [...requestEvidenceRefs],
        outcomeEvidenceRefs: [...outcomeEvidenceRefs],
      },
      state: 'candidate' as const,
      authorityEffect: 'none' as const,
    };
  });

  return {
    planRef: facts.planRef,
    requestRef: facts.requestRef,
    status: 'resolved',
    slices,
    authorityEffect: 'none',
  };
}

function unresolved(
  facts: ValidatedRequestSliceFacts,
  unresolvedOutcome: 'require_context' | 'rescope' | 'block',
  missingContextKinds?: readonly RequestSliceMissingContextKind[],
): UnresolvedRequestSliceDecomposition {
  return {
    planRef: facts.planRef,
    requestRef: facts.requestRef,
    status: 'unresolved',
    slices: [],
    ...(missingContextKinds ? { missingContextKinds: [...missingContextKinds] } : {}),
    unresolvedOutcome,
    authorityEffect: 'none',
  };
}

function requestSliceFactsFrom(input: unknown): ValidatedRequestSliceFacts {
  const material = exactRecord(
    input,
    ['requestRef', 'planRef', 'boundaryState', 'outcomes', 'evidenceRefs'],
    [],
  );
  const boundaryState = enumValue(
    ownValue(material, 'boundaryState'),
    REQUEST_SLICE_BOUNDARY_STATES,
  );
  const outcomes = outcomeArray(ownValue(material, 'outcomes')).map(outcomeFactFrom);
  assertBoundaryShape(boundaryState, outcomes);

  return {
    requestRef: valueSafeRef(ownValue(material, 'requestRef')),
    planRef: valueSafeRef(ownValue(material, 'planRef')),
    boundaryState,
    outcomes,
    evidenceRefs: nonEmptyRefArray(ownValue(material, 'evidenceRefs')),
  };
}

function outcomeFactFrom(value: unknown): RequestSliceOutcomeFact {
  const material = exactRecord(
    value,
    [
      'sliceRef',
      'boundedOutcomeRef',
      'dependencyState',
      'dependsOnOutcomeRefs',
      'alternativeOutcomeRefs',
      'evidenceRefs',
    ],
    [],
  );
  const dependencyState = enumValue(
    ownValue(material, 'dependencyState'),
    REQUEST_SLICE_DEPENDENCY_STATES,
  );
  const dependsOnOutcomeRefs = refArray(ownValue(material, 'dependsOnOutcomeRefs'), true);
  if (
    (dependencyState === 'resolved' && dependsOnOutcomeRefs.length === 0) ||
    (dependencyState !== 'resolved' && dependsOnOutcomeRefs.length > 0)
  ) {
    throw new RequestSliceDecompositionError('material_invalid');
  }

  return {
    sliceRef: valueSafeRef(ownValue(material, 'sliceRef')),
    boundedOutcomeRef: valueSafeRef(ownValue(material, 'boundedOutcomeRef')),
    dependencyState,
    dependsOnOutcomeRefs,
    alternativeOutcomeRefs: refArray(ownValue(material, 'alternativeOutcomeRefs'), true),
    evidenceRefs: nonEmptyRefArray(ownValue(material, 'evidenceRefs')),
  };
}

function assertBoundaryShape(
  boundaryState: RequestSliceBoundaryState,
  outcomes: readonly RequestSliceOutcomeFact[],
): void {
  if (boundaryState === 'unbounded') {
    if (outcomes.length !== 0) throw new RequestSliceDecompositionError('material_invalid');
    return;
  }
  if (boundaryState === 'mixed_bounded_outcomes') {
    if (outcomes.length < 2) throw new RequestSliceDecompositionError('material_invalid');
    return;
  }
  if (
    outcomes.length !== 1 ||
    outcomes[0]?.dependencyState !== 'root' ||
    outcomes[0].dependsOnOutcomeRefs.length !== 0 ||
    outcomes[0].alternativeOutcomeRefs.length !== 0
  ) {
    throw new RequestSliceDecompositionError('material_invalid');
  }
}

function validateAndOrderOutcomes(
  facts: ValidatedRequestSliceFacts,
): readonly RequestSliceOutcomeFact[] {
  assertUnique(facts.outcomes.map(outcome => outcome.sliceRef));
  assertUnique(facts.outcomes.map(outcome => outcome.boundedOutcomeRef));

  const outcomeByRef = new Map(
    facts.outcomes.map(outcome => [outcome.boundedOutcomeRef, outcome] as const),
  );
  for (const outcome of facts.outcomes) {
    for (const dependencyRef of outcome.dependsOnOutcomeRefs) {
      if (!outcomeByRef.has(dependencyRef)) {
        throw new RequestSliceDecompositionError('dependency_missing');
      }
      if (dependencyRef === outcome.boundedOutcomeRef) {
        throw new RequestSliceDecompositionError('dependency_cycle');
      }
    }
    for (const alternativeRef of outcome.alternativeOutcomeRefs) {
      if (!outcomeByRef.has(alternativeRef)) {
        throw new RequestSliceDecompositionError('dependency_missing');
      }
    }
  }

  return topologicallyOrderedOutcomes(facts.outcomes, outcomeByRef);
}

function topologicallyOrderedOutcomes(
  outcomes: readonly RequestSliceOutcomeFact[],
  outcomeByRef: ReadonlyMap<string, RequestSliceOutcomeFact>,
): readonly RequestSliceOutcomeFact[] {
  const dependencyCount = new Map<string, number>();
  const dependents = new Map<string, RequestSliceOutcomeFact[]>();
  for (const outcome of outcomes) {
    dependencyCount.set(outcome.boundedOutcomeRef, outcome.dependsOnOutcomeRefs.length);
    for (const dependencyRef of outcome.dependsOnOutcomeRefs) {
      const values = dependents.get(dependencyRef) ?? [];
      values.push(outcome);
      dependents.set(dependencyRef, values);
    }
  }

  const ready = outcomes
    .filter(outcome => dependencyCount.get(outcome.boundedOutcomeRef) === 0)
    .sort(compareOutcomesBySliceRef);
  const ordered: RequestSliceOutcomeFact[] = [];

  while (ready.length > 0) {
    const outcome = ready.shift();
    if (!outcome) throw new RequestSliceDecompositionError('material_invalid');
    ordered.push(outcome);
    for (const dependent of dependents.get(outcome.boundedOutcomeRef) ?? []) {
      const remaining = (dependencyCount.get(dependent.boundedOutcomeRef) ?? 0) - 1;
      dependencyCount.set(dependent.boundedOutcomeRef, remaining);
      if (remaining === 0) {
        if (!outcomeByRef.has(dependent.boundedOutcomeRef)) {
          throw new RequestSliceDecompositionError('dependency_missing');
        }
        ready.push(dependent);
        ready.sort(compareOutcomesBySliceRef);
      }
    }
  }

  if (ordered.length !== outcomes.length) {
    throw new RequestSliceDecompositionError('dependency_cycle');
  }
  return ordered;
}

function hasDependencyAlternativeContradiction(
  outcomes: readonly RequestSliceOutcomeFact[],
): boolean {
  return outcomes.some(outcome => {
    const alternatives = new Set(outcome.alternativeOutcomeRefs);
    return outcome.dependsOnOutcomeRefs.some(ref => alternatives.has(ref));
  });
}

function mappedSortedRefs(
  outcomeRefs: readonly string[],
  sliceRefByOutcomeRef: ReadonlyMap<string, string>,
): readonly string[] {
  return outcomeRefs
    .map(outcomeRef => {
      const sliceRef = sliceRefByOutcomeRef.get(outcomeRef);
      if (!sliceRef) throw new RequestSliceDecompositionError('dependency_missing');
      return sliceRef;
    })
    .sort(compareStrings);
}

function compareOutcomesBySliceRef(
  left: RequestSliceOutcomeFact,
  right: RequestSliceOutcomeFact,
): number {
  return compareStrings(left.sliceRef, right.sliceRef);
}

function sortedValues(values: readonly string[]): readonly string[] {
  return [...new Set(values)].sort(compareStrings);
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function exactRecord<K extends string>(
  value: unknown,
  requiredKeys: readonly K[],
  optionalKeys: readonly string[],
): Record<PropertyKey, unknown> {
  if (!isPlainRecord(value)) throw new RequestSliceDecompositionError('material_invalid');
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
    throw new RequestSliceDecompositionError('material_invalid');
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
    throw new RequestSliceDecompositionError('ref_invalid');
  }
  return value;
}

function nonEmptyRefArray(value: unknown): readonly string[] {
  const refs = refArray(value, false);
  if (refs.length === 0) throw new RequestSliceDecompositionError('material_invalid');
  return refs;
}

function refArray(value: unknown, allowEmpty: boolean): readonly string[] {
  const items = boundedArray(value, MAX_REF_LIST_ITEMS);
  if (!allowEmpty && items.length === 0) {
    throw new RequestSliceDecompositionError('material_invalid');
  }
  const refs = items.map(valueSafeRef);
  assertUnique(refs);
  return refs;
}

function outcomeArray(value: unknown): readonly unknown[] {
  return boundedArray(value, MAX_OUTCOME_COUNT);
}

function boundedArray(value: unknown, maximum: number): readonly unknown[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    value.length > maximum ||
    !hasOnlyDenseCanonicalArrayKeys(value)
  ) {
    throw new RequestSliceDecompositionError('material_invalid');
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

function enumValue<T extends string>(value: unknown, allowed: readonly T[]): T {
  if (typeof value !== 'string' || !allowed.some(candidate => candidate === value)) {
    throw new RequestSliceDecompositionError('material_invalid');
  }
  return value as T;
}

function assertUnique(values: readonly string[]): void {
  if (new Set(values).size !== values.length) {
    throw new RequestSliceDecompositionError('duplicate_ref');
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
      throw new RequestSliceDecompositionError('material_invalid');
    }
    if (active.has(candidate)) throw new RequestSliceDecompositionError('material_invalid');
    if (completed.has(candidate)) continue;

    const prototype = Reflect.getPrototypeOf(candidate);
    if (prototype !== Object.prototype && prototype !== Array.prototype) {
      throw new RequestSliceDecompositionError('material_invalid');
    }

    active.add(candidate);
    stack.push({ phase: 'exit', value: candidate, depth: frame.depth });
    const keys = Reflect.ownKeys(candidate);
    visitedEntries += 1 + keys.length;
    if (visitedEntries > MAX_MATERIAL_SCAN_ENTRIES) {
      throw new RequestSliceDecompositionError('material_invalid');
    }

    for (let index = keys.length - 1; index >= 0; index -= 1) {
      const key = keys[index];
      if (typeof key !== 'string') {
        throw new RequestSliceDecompositionError('material_invalid');
      }
      const normalizedKey = key.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      if (REPLAYABLE_AUTHORITY_KEYS.has(normalizedKey)) {
        throw new RequestSliceDecompositionError('replayable_authority_material');
      }
      const descriptor = Reflect.getOwnPropertyDescriptor(candidate, key);
      if (!descriptor || !('value' in descriptor)) {
        throw new RequestSliceDecompositionError('material_invalid');
      }
      stack.push({ phase: 'enter', value: descriptor.value, depth: frame.depth + 1 });
    }
  }
}

function normalizedDecompositionError(error: unknown): RequestSliceDecompositionError {
  return error instanceof RequestSliceDecompositionError
    ? error
    : new RequestSliceDecompositionError('material_invalid');
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) deepFreeze(descriptor.value);
  }
  return Object.freeze(value);
}
