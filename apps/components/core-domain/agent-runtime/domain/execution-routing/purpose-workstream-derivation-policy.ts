import type {
  RoutingPurposeRequirement,
  RoutingWorkstreamRequirement,
} from './routing-domain-contract.js';
import {
  ROUTING_COMMON_WORKSTREAMS,
  ROUTING_WORK_PURPOSES,
  type RoutingCommonWorkstream,
  type RoutingUnresolvedOutcome,
  type RoutingWorkPurpose,
} from './routing-vocabulary.js';

const MAX_ID_LENGTH = 128;
const MAX_REF_LENGTH = 256;
const MAX_LIST_ITEMS = 64;
const MAX_ACCEPTED_REVISION = 2_147_483_647;
const MAX_MATERIAL_SCAN_DEPTH = 64;
const MAX_MATERIAL_SCAN_ENTRIES = 4_096;
const VALUE_SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._:@+-]*$/;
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

export const PURPOSE_DERIVATION_SIGNALS = Object.freeze([
  'explain_material',
  'gather_fresh_evidence',
  'identify_root_cause',
  'produce_plan',
  'produce_design',
  'implement_behavior_change',
  'restructure_preserving_behavior',
  'assess_against_criteria',
  'combine_accepted_outputs',
  'observe_state',
  'restore_state',
  'package_accepted_delivery',
] as const);

export type PurposeDerivationSignal = (typeof PURPOSE_DERIVATION_SIGNALS)[number];

export const WORKSTREAM_DERIVATION_SIGNALS = Object.freeze([
  'planning_responsibility',
  'design_responsibility',
  'implementation_responsibility',
  'review_responsibility',
  'validation_testing_responsibility',
  'security_responsibility',
  'data_migration_responsibility',
  'integration_responsibility',
  'delivery_responsibility',
  'operations_responsibility',
  'documentation_responsibility',
  'frontend_implementation_responsibility',
  'backend_implementation_responsibility',
  'performance_responsibility',
] as const);

export type WorkstreamDerivationSignal = (typeof WORKSTREAM_DERIVATION_SIGNALS)[number];

export const PURPOSE_WORKSTREAM_MISSING_CONTEXT_KINDS = Object.freeze([
  'bounded_outcome',
  'outcome_classification',
  'workstream_classification',
  'accepted_continuation_purpose',
  'accepted_continuation_revision',
  'qualified_workstream_registry',
  'responsibility_requirement',
] as const);

export type PurposeWorkstreamMissingContextKind =
  (typeof PURPOSE_WORKSTREAM_MISSING_CONTEXT_KINDS)[number];

export type PurposeWorkstreamDerivationErrorReason =
  | 'material_invalid'
  | 'material_bounds_invalid'
  | 'id_invalid'
  | 'ref_invalid'
  | 'duplicate_ref'
  | 'evidence_empty'
  | 'purpose_signal_invalid'
  | 'workstream_signal_invalid'
  | 'boundary_state_invalid'
  | 'outcome_state_invalid'
  | 'specialty_state_invalid'
  | 'continuation_invalid'
  | 'revision_invalid'
  | 'replayable_authority_material';

export class PurposeWorkstreamDerivationError extends Error {
  readonly name = 'PurposeWorkstreamDerivationError';
  readonly wouldBlock = true;

  constructor(readonly reason: PurposeWorkstreamDerivationErrorReason) {
    super(`purpose and workstream derivation blocked: ${reason}`);
  }
}

export interface PurposeSignalFact {
  readonly signal: PurposeDerivationSignal;
  readonly evidenceRefs: readonly string[];
}

export interface WorkstreamSignalFact {
  readonly signal: WorkstreamDerivationSignal;
  readonly responsibilityRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export interface QualifiedWorkstreamHint {
  readonly namespace: string;
  readonly specialtyId: string;
  readonly responsibilityRefs: readonly string[];
  readonly evidenceRefs: readonly string[];
}

export type PurposeContinuationFacts =
  | { readonly kind: 'none' }
  | {
      readonly kind: 'accepted';
      readonly acceptedPurpose: RoutingWorkPurpose;
      readonly acceptedPurposeRef: string;
      readonly acceptedRevision: number;
      readonly evidenceRefs: readonly string[];
    }
  | {
      readonly kind: 'unresolved';
      readonly reason: 'accepted_purpose_missing' | 'accepted_purpose_stale';
      readonly evidenceRefs: readonly string[];
    };

export interface PurposeWorkstreamDerivationInput {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly boundaryState: 'single_requested_outcome' | 'mixed_requested_outcomes' | 'unbounded';
  readonly outcomeState: 'classified' | 'ambiguous' | 'missing';
  readonly purposeSignals: readonly PurposeSignalFact[];
  readonly specialtyState: 'classified' | 'ambiguous' | 'missing';
  readonly workstreamSignals: readonly WorkstreamSignalFact[];
  readonly qualifiedWorkstreamHints: readonly QualifiedWorkstreamHint[];
  readonly continuation: PurposeContinuationFacts;
}

interface PurposeWorkstreamDerivationBase {
  readonly purposeCandidates: readonly RoutingPurposeRequirement[];
  readonly workstreamCandidates: readonly RoutingWorkstreamRequirement[];
  readonly authorityEffect: 'none';
}

export interface ResolvedPurposeWorkstreamDerivation extends PurposeWorkstreamDerivationBase {
  readonly status: 'resolved';
}

export interface UnresolvedPurposeWorkstreamDerivation extends PurposeWorkstreamDerivationBase {
  readonly status: 'unresolved';
  readonly missingContextKinds: readonly PurposeWorkstreamMissingContextKind[];
  readonly unresolvedOutcome: Extract<
    RoutingUnresolvedOutcome,
    'require_context' | 'rescope' | 'block'
  >;
}

export type PurposeWorkstreamDerivation =
  | ResolvedPurposeWorkstreamDerivation
  | UnresolvedPurposeWorkstreamDerivation;

interface ValidatedPurposeWorkstreamFacts {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly boundaryState: PurposeWorkstreamDerivationInput['boundaryState'];
  readonly outcomeState: PurposeWorkstreamDerivationInput['outcomeState'];
  readonly purposeSignals: readonly PurposeSignalFact[];
  readonly specialtyState: PurposeWorkstreamDerivationInput['specialtyState'];
  readonly workstreamSignals: readonly WorkstreamSignalFact[];
  readonly qualifiedWorkstreamHints: readonly QualifiedWorkstreamHint[];
  readonly continuation: PurposeContinuationFacts;
}

const PURPOSE_BY_SIGNAL: Readonly<Record<PurposeDerivationSignal, RoutingWorkPurpose>> =
  Object.freeze({
    explain_material: 'explain',
    gather_fresh_evidence: 'research',
    identify_root_cause: 'diagnose',
    produce_plan: 'plan',
    produce_design: 'design',
    implement_behavior_change: 'implement',
    restructure_preserving_behavior: 'refactor',
    assess_against_criteria: 'validate',
    combine_accepted_outputs: 'integrate',
    observe_state: 'monitor',
    restore_state: 'recover',
    package_accepted_delivery: 'deliver',
  });

const WORKSTREAM_BY_SIGNAL: Readonly<Record<WorkstreamDerivationSignal, RoutingCommonWorkstream>> =
  Object.freeze({
    planning_responsibility: 'planning',
    design_responsibility: 'design',
    implementation_responsibility: 'implementation',
    review_responsibility: 'review',
    validation_testing_responsibility: 'validation_testing',
    security_responsibility: 'security',
    data_migration_responsibility: 'data_migration',
    integration_responsibility: 'integration',
    delivery_responsibility: 'delivery',
    operations_responsibility: 'operations',
    documentation_responsibility: 'documentation',
    frontend_implementation_responsibility: 'frontend_implementation',
    backend_implementation_responsibility: 'backend_implementation',
    performance_responsibility: 'performance',
  });

export function derivePurposeAndWorkstreamRequirements(
  input: unknown,
): PurposeWorkstreamDerivation {
  try {
    assertValueSafeMaterial(input);
    const facts = purposeWorkstreamFactsFrom(input);
    return deepFreeze(derivationFrom(facts));
  } catch (error) {
    throw normalizedDerivationError(error);
  }
}

function derivationFrom(facts: ValidatedPurposeWorkstreamFacts): PurposeWorkstreamDerivation {
  if (facts.boundaryState !== 'single_requested_outcome') {
    return unresolved([], [], ['bounded_outcome'], 'rescope');
  }

  const purposeCandidates = purposeCandidatesFrom(facts);
  const workstreamCandidates = workstreamCandidatesFrom(facts);
  const missingContextKinds: PurposeWorkstreamMissingContextKind[] = [];
  let outcome: 'require_context' | 'block' = 'require_context';

  if (facts.continuation.kind === 'unresolved') {
    missingContextKinds.push(
      facts.continuation.reason === 'accepted_purpose_missing'
        ? 'accepted_continuation_purpose'
        : 'accepted_continuation_revision',
    );
  }

  if (facts.continuation.kind === 'accepted' && hasContinuationConflict(facts)) {
    missingContextKinds.push('outcome_classification', 'accepted_continuation_purpose');
    outcome = 'block';
  } else if (facts.continuation.kind !== 'accepted') {
    if (facts.outcomeState === 'ambiguous') {
      missingContextKinds.push('outcome_classification');
      outcome = 'block';
    } else if (facts.outcomeState === 'missing' || purposeCandidates.length === 0) {
      missingContextKinds.push('outcome_classification');
    }
  }

  if (facts.specialtyState === 'ambiguous') {
    missingContextKinds.push('workstream_classification');
    outcome = 'block';
  } else if (facts.specialtyState === 'missing') {
    missingContextKinds.push('workstream_classification');
  }

  if (facts.qualifiedWorkstreamHints.length > 0) {
    missingContextKinds.push('qualified_workstream_registry');
  }
  if (workstreamCandidates.some(candidate => candidate.responsibilityRefs.length === 0)) {
    missingContextKinds.push('responsibility_requirement');
  }

  const orderedMissingContextKinds = orderedMissingKinds(missingContextKinds);
  if (orderedMissingContextKinds.length > 0) {
    return unresolved(purposeCandidates, workstreamCandidates, orderedMissingContextKinds, outcome);
  }

  return {
    status: 'resolved',
    purposeCandidates,
    workstreamCandidates,
    authorityEffect: 'none',
  };
}

function unresolved(
  purposeCandidates: readonly RoutingPurposeRequirement[],
  workstreamCandidates: readonly RoutingWorkstreamRequirement[],
  missingContextKinds: readonly PurposeWorkstreamMissingContextKind[],
  unresolvedOutcome: 'require_context' | 'rescope' | 'block',
): UnresolvedPurposeWorkstreamDerivation {
  return {
    status: 'unresolved',
    purposeCandidates,
    workstreamCandidates,
    missingContextKinds: [...missingContextKinds],
    unresolvedOutcome,
    authorityEffect: 'none',
  };
}

function purposeCandidatesFrom(
  facts: ValidatedPurposeWorkstreamFacts,
): readonly RoutingPurposeRequirement[] {
  const evidenceByPurpose = new Map<RoutingWorkPurpose, Set<string>>();
  for (const signal of facts.purposeSignals) {
    addAll(evidenceByPurpose, PURPOSE_BY_SIGNAL[signal.signal], signal.evidenceRefs);
  }

  if (facts.continuation.kind === 'accepted' && !hasContinuationConflict(facts)) {
    addAll(evidenceByPurpose, facts.continuation.acceptedPurpose, [
      facts.continuation.acceptedPurposeRef,
      ...facts.continuation.evidenceRefs,
    ]);
  }

  return ROUTING_WORK_PURPOSES.filter(purpose => evidenceByPurpose.has(purpose)).map(purpose => ({
    purpose,
    evidenceRefs: sortedValues(evidenceByPurpose.get(purpose)),
  }));
}

function hasContinuationConflict(facts: ValidatedPurposeWorkstreamFacts): boolean {
  if (facts.continuation.kind !== 'accepted') return false;
  const acceptedPurpose = facts.continuation.acceptedPurpose;
  return facts.purposeSignals.some(signal => PURPOSE_BY_SIGNAL[signal.signal] !== acceptedPurpose);
}

function workstreamCandidatesFrom(
  facts: ValidatedPurposeWorkstreamFacts,
): readonly RoutingWorkstreamRequirement[] {
  const common = new Map<
    RoutingCommonWorkstream,
    { readonly responsibilityRefs: Set<string>; readonly evidenceRefs: Set<string> }
  >();
  for (const signal of facts.workstreamSignals) {
    const workstreamId = WORKSTREAM_BY_SIGNAL[signal.signal];
    const aggregate = aggregateFor(common, workstreamId);
    addValues(aggregate.responsibilityRefs, signal.responsibilityRefs);
    addValues(aggregate.evidenceRefs, signal.evidenceRefs);
  }

  const commonCandidates: RoutingWorkstreamRequirement[] = ROUTING_COMMON_WORKSTREAMS.filter(
    workstreamId => common.has(workstreamId),
  ).map(workstreamId => {
    const aggregate = common.get(workstreamId);
    if (!aggregate) throw new PurposeWorkstreamDerivationError('material_invalid');
    return {
      kind: 'common',
      workstreamId,
      responsibilityRefs: sortedValues(aggregate.responsibilityRefs),
      evidenceRefs: sortedValues(aggregate.evidenceRefs),
    };
  });

  const qualified = new Map<
    string,
    {
      readonly namespace: string;
      readonly workstreamId: string;
      readonly responsibilityRefs: Set<string>;
      readonly evidenceRefs: Set<string>;
    }
  >();
  for (const hint of facts.qualifiedWorkstreamHints) {
    const key = `${hint.namespace}\u0000${hint.specialtyId}`;
    let aggregate = qualified.get(key);
    if (!aggregate) {
      aggregate = {
        namespace: hint.namespace,
        workstreamId: hint.specialtyId,
        responsibilityRefs: new Set(),
        evidenceRefs: new Set(),
      };
      qualified.set(key, aggregate);
    }
    addValues(aggregate.responsibilityRefs, hint.responsibilityRefs);
    addValues(aggregate.evidenceRefs, hint.evidenceRefs);
  }

  const qualifiedCandidates: RoutingWorkstreamRequirement[] = [...qualified.values()]
    .sort(
      (left, right) =>
        compareStrings(left.namespace, right.namespace) ||
        compareStrings(left.workstreamId, right.workstreamId),
    )
    .map(candidate => ({
      kind: 'qualified',
      namespace: candidate.namespace,
      workstreamId: candidate.workstreamId,
      resolution: 'unresolved_registry',
      responsibilityRefs: sortedValues(candidate.responsibilityRefs),
      evidenceRefs: sortedValues(candidate.evidenceRefs),
    }));

  return [...commonCandidates, ...qualifiedCandidates];
}

function aggregateFor<Key>(
  values: Map<
    Key,
    { readonly responsibilityRefs: Set<string>; readonly evidenceRefs: Set<string> }
  >,
  key: Key,
): { readonly responsibilityRefs: Set<string>; readonly evidenceRefs: Set<string> } {
  let aggregate = values.get(key);
  if (!aggregate) {
    aggregate = { responsibilityRefs: new Set(), evidenceRefs: new Set() };
    values.set(key, aggregate);
  }
  return aggregate;
}

function addAll<Key>(values: Map<Key, Set<string>>, key: Key, refs: readonly string[]): void {
  let aggregate = values.get(key);
  if (!aggregate) {
    aggregate = new Set();
    values.set(key, aggregate);
  }
  addValues(aggregate, refs);
}

function addValues(target: Set<string>, values: readonly string[]): void {
  for (const value of values) target.add(value);
}

function sortedValues(values: ReadonlySet<string> | undefined): readonly string[] {
  return values ? [...values].sort(compareStrings) : [];
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function orderedMissingKinds(
  values: readonly PurposeWorkstreamMissingContextKind[],
): readonly PurposeWorkstreamMissingContextKind[] {
  const included = new Set(values);
  return PURPOSE_WORKSTREAM_MISSING_CONTEXT_KINDS.filter(value => included.has(value));
}

function purposeWorkstreamFactsFrom(input: unknown): ValidatedPurposeWorkstreamFacts {
  const material = exactRecord(
    input,
    [
      'sliceRef',
      'boundedOutcomeRef',
      'boundaryState',
      'outcomeState',
      'purposeSignals',
      'specialtyState',
      'workstreamSignals',
      'qualifiedWorkstreamHints',
      'continuation',
    ],
    [],
  );
  return {
    sliceRef: valueSafeRef(ownValue(material, 'sliceRef')),
    boundedOutcomeRef: valueSafeRef(ownValue(material, 'boundedOutcomeRef')),
    boundaryState: enumValue(
      ownValue(material, 'boundaryState'),
      ['single_requested_outcome', 'mixed_requested_outcomes', 'unbounded'] as const,
      'boundary_state_invalid',
    ),
    outcomeState: enumValue(
      ownValue(material, 'outcomeState'),
      ['classified', 'ambiguous', 'missing'] as const,
      'outcome_state_invalid',
    ),
    purposeSignals: boundedArray(ownValue(material, 'purposeSignals'), true).map(purposeSignalFrom),
    specialtyState: enumValue(
      ownValue(material, 'specialtyState'),
      ['classified', 'ambiguous', 'missing'] as const,
      'specialty_state_invalid',
    ),
    workstreamSignals: boundedArray(ownValue(material, 'workstreamSignals'), true).map(
      workstreamSignalFrom,
    ),
    qualifiedWorkstreamHints: boundedArray(
      ownValue(material, 'qualifiedWorkstreamHints'),
      true,
    ).map(qualifiedWorkstreamHintFrom),
    continuation: continuationFrom(ownValue(material, 'continuation')),
  };
}

function purposeSignalFrom(value: unknown): PurposeSignalFact {
  const material = exactRecord(value, ['signal', 'evidenceRefs'], []);
  return {
    signal: enumValue(
      ownValue(material, 'signal'),
      PURPOSE_DERIVATION_SIGNALS,
      'purpose_signal_invalid',
    ),
    evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
  };
}

function workstreamSignalFrom(value: unknown): WorkstreamSignalFact {
  const material = exactRecord(value, ['signal', 'responsibilityRefs', 'evidenceRefs'], []);
  return {
    signal: enumValue(
      ownValue(material, 'signal'),
      WORKSTREAM_DERIVATION_SIGNALS,
      'workstream_signal_invalid',
    ),
    responsibilityRefs: refArray(ownValue(material, 'responsibilityRefs'), true),
    evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
  };
}

function qualifiedWorkstreamHintFrom(value: unknown): QualifiedWorkstreamHint {
  const material = exactRecord(
    value,
    ['namespace', 'specialtyId', 'responsibilityRefs', 'evidenceRefs'],
    [],
  );
  return {
    namespace: valueSafeId(ownValue(material, 'namespace')),
    specialtyId: valueSafeId(ownValue(material, 'specialtyId')),
    responsibilityRefs: refArray(ownValue(material, 'responsibilityRefs'), true),
    evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
  };
}

function continuationFrom(value: unknown): PurposeContinuationFacts {
  const kindRecord = exactRecord(
    value,
    ['kind'],
    ['acceptedPurpose', 'acceptedPurposeRef', 'acceptedRevision', 'reason', 'evidenceRefs'],
  );
  const kind = enumValue(
    ownValue(kindRecord, 'kind'),
    ['none', 'accepted', 'unresolved'] as const,
    'continuation_invalid',
  );
  if (kind === 'none') {
    exactRecord(value, ['kind'], []);
    return { kind };
  }
  if (kind === 'accepted') {
    const material = exactRecord(
      value,
      ['kind', 'acceptedPurpose', 'acceptedPurposeRef', 'acceptedRevision', 'evidenceRefs'],
      [],
    );
    return {
      kind,
      acceptedPurpose: enumValue(
        ownValue(material, 'acceptedPurpose'),
        ROUTING_WORK_PURPOSES,
        'continuation_invalid',
      ),
      acceptedPurposeRef: valueSafeRef(ownValue(material, 'acceptedPurposeRef')),
      acceptedRevision: boundedInteger(
        ownValue(material, 'acceptedRevision'),
        MAX_ACCEPTED_REVISION,
        'revision_invalid',
      ),
      evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
    };
  }
  const material = exactRecord(value, ['kind', 'reason', 'evidenceRefs'], []);
  return {
    kind,
    reason: enumValue(
      ownValue(material, 'reason'),
      ['accepted_purpose_missing', 'accepted_purpose_stale'] as const,
      'continuation_invalid',
    ),
    evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
  };
}

function exactRecord<K extends string>(
  value: unknown,
  requiredKeys: readonly K[],
  optionalKeys: readonly string[],
): Record<PropertyKey, unknown> {
  if (!isPlainRecord(value)) throw new PurposeWorkstreamDerivationError('material_invalid');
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
    throw new PurposeWorkstreamDerivationError('material_invalid');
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

function valueSafeId(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > MAX_ID_LENGTH ||
    !VALUE_SAFE_ID.test(value)
  ) {
    throw new PurposeWorkstreamDerivationError('id_invalid');
  }
  return value;
}

function valueSafeRef(value: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > MAX_REF_LENGTH ||
    !VALUE_SAFE_REF.test(value)
  ) {
    throw new PurposeWorkstreamDerivationError('ref_invalid');
  }
  return value;
}

function nonEmptyEvidenceRefs(value: unknown): readonly string[] {
  const refs = refArray(value, true);
  if (refs.length === 0) throw new PurposeWorkstreamDerivationError('evidence_empty');
  return refs;
}

function refArray(value: unknown, allowEmpty: boolean): readonly string[] {
  const items = boundedArray(value, allowEmpty);
  const refs: string[] = [];
  for (const item of items) refs.push(valueSafeRef(item));
  if (new Set(refs).size !== refs.length) {
    throw new PurposeWorkstreamDerivationError('duplicate_ref');
  }
  return refs;
}

function boundedArray(value: unknown, allowEmpty: boolean): readonly unknown[] {
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) {
    throw new PurposeWorkstreamDerivationError('material_invalid');
  }
  if (value.length > MAX_LIST_ITEMS) {
    throw new PurposeWorkstreamDerivationError('material_bounds_invalid');
  }
  if ((!allowEmpty && value.length === 0) || !hasOnlyDenseCanonicalArrayKeys(value)) {
    throw new PurposeWorkstreamDerivationError('material_invalid');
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
  reason: PurposeWorkstreamDerivationErrorReason,
): T {
  if (typeof value !== 'string' || !allowed.some(candidate => candidate === value)) {
    throw new PurposeWorkstreamDerivationError(reason);
  }
  return value as T;
}

function boundedInteger(
  value: unknown,
  maximum: number,
  reason: PurposeWorkstreamDerivationErrorReason,
): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0 || (value as number) > maximum) {
    throw new PurposeWorkstreamDerivationError(reason);
  }
  return value as number;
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
      throw new PurposeWorkstreamDerivationError('material_bounds_invalid');
    }
    if (active.has(candidate)) throw new PurposeWorkstreamDerivationError('material_invalid');
    if (completed.has(candidate)) continue;

    const prototype = Reflect.getPrototypeOf(candidate);
    if (prototype !== Object.prototype && prototype !== Array.prototype) {
      throw new PurposeWorkstreamDerivationError('material_invalid');
    }

    active.add(candidate);
    stack.push({ phase: 'exit', value: candidate, depth: frame.depth });
    const keys = Reflect.ownKeys(candidate);
    visitedEntries += 1 + keys.length;
    if (visitedEntries > MAX_MATERIAL_SCAN_ENTRIES) {
      throw new PurposeWorkstreamDerivationError('material_bounds_invalid');
    }

    for (let index = keys.length - 1; index >= 0; index -= 1) {
      const key = keys[index];
      if (typeof key !== 'string') {
        throw new PurposeWorkstreamDerivationError('material_invalid');
      }
      if (REPLAYABLE_AUTHORITY_KEYS.has(key.replaceAll('_', '').toLowerCase())) {
        throw new PurposeWorkstreamDerivationError('replayable_authority_material');
      }
      const descriptor = Reflect.getOwnPropertyDescriptor(candidate, key);
      if (!descriptor || !('value' in descriptor)) {
        throw new PurposeWorkstreamDerivationError('material_invalid');
      }
      stack.push({ phase: 'enter', value: descriptor.value, depth: frame.depth + 1 });
    }
  }
}

function normalizedDerivationError(error: unknown): PurposeWorkstreamDerivationError {
  return error instanceof PurposeWorkstreamDerivationError
    ? error
    : new PurposeWorkstreamDerivationError('material_invalid');
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) deepFreeze(descriptor.value);
  }
  return Object.freeze(value);
}
