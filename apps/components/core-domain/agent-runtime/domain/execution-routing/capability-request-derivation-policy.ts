import type { RoutingCapabilityRequest } from './routing-domain-contract.js';
import {
  ROUTING_CAPABILITY_IDS,
  ROUTING_STANDARD_EFFECT_IDS,
  type RoutingCapabilityId,
  type RoutingStandardEffectId,
} from './routing-vocabulary.js';

const MAX_REF_LENGTH = 256;
const MAX_LIST_ITEMS = 64;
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

const CAPABILITY_BY_EFFECT = Object.freeze({
  workspace_read: 'workspace_read',
  artifact_write: 'artifact_write',
  mutation: 'workspace_write',
  command_execution: 'command_execute',
  external_action: 'external_action',
  dispatch: 'agent_dispatch',
  commit: 'commit_create',
  completion: undefined,
  session_observation: 'session_observe',
  session_control: 'session_control',
} as const satisfies Readonly<Record<RoutingStandardEffectId, RoutingCapabilityId | undefined>>);

export const CAPABILITY_REQUEST_DERIVATION_SIGNALS = Object.freeze([
  'requested_effect',
  'explicit_capability',
] as const);

export type CapabilityRequestDerivationSignal =
  (typeof CAPABILITY_REQUEST_DERIVATION_SIGNALS)[number];

export type CapabilityRequestSignalFact =
  | {
      readonly signalRef: string;
      readonly signal: 'requested_effect';
      readonly effectId: RoutingStandardEffectId;
      readonly evidenceRefs: readonly string[];
    }
  | {
      readonly signalRef: string;
      readonly signal: 'explicit_capability';
      readonly capabilityId: RoutingCapabilityId;
      readonly requirement: 'required' | 'optional';
      readonly evidenceRefs: readonly string[];
    };

export interface CapabilityRequestDerivationInput {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly signals: readonly CapabilityRequestSignalFact[];
  readonly evidenceRefs: readonly string[];
}

interface CapabilityRequestDerivationBase {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly capabilityRequests: readonly RoutingCapabilityRequest[];
  readonly selectionEvidenceRefs: readonly string[];
  readonly authorityEffect: 'none';
}

export interface ResolvedCapabilityRequestDerivation extends CapabilityRequestDerivationBase {
  readonly status: 'resolved';
}

export interface UnresolvedCapabilityRequestDerivation extends CapabilityRequestDerivationBase {
  readonly status: 'unresolved';
  readonly missingContextKinds: readonly ['capability_request_signals'];
  readonly unresolvedOutcome: 'require_context';
}

export type CapabilityRequestDerivation =
  | ResolvedCapabilityRequestDerivation
  | UnresolvedCapabilityRequestDerivation;

export type CapabilityRequestDerivationErrorReason =
  | 'material_invalid'
  | 'ref_invalid'
  | 'duplicate_ref'
  | 'effect_invalid'
  | 'capability_invalid'
  | 'evidence_empty'
  | 'replayable_authority_material';

export class CapabilityRequestDerivationError extends Error {
  readonly name = 'CapabilityRequestDerivationError';
  readonly wouldBlock = true;
  readonly authorityEffect = 'none';

  constructor(readonly reason: CapabilityRequestDerivationErrorReason) {
    super(`capability-request derivation blocked: ${reason}`);
  }
}

interface ValidatedCapabilityRequestFacts {
  readonly sliceRef: string;
  readonly boundedOutcomeRef: string;
  readonly signals: readonly CapabilityRequestSignalFact[];
  readonly evidenceRefs: readonly string[];
}

interface AccumulatedCapabilityRequest {
  requirement: 'required' | 'optional';
  readonly evidenceRefs: Set<string>;
}

export function deriveCapabilityRequests(input: unknown): CapabilityRequestDerivation {
  try {
    assertValueSafeMaterial(input);
    const facts = capabilityRequestFactsFrom(input);
    return deepFreeze(derivationFrom(facts));
  } catch (error) {
    throw normalizedDerivationError(error);
  }
}

function derivationFrom(facts: ValidatedCapabilityRequestFacts): CapabilityRequestDerivation {
  const selectionEvidenceRefs = sortedValues([
    ...facts.evidenceRefs,
    ...facts.signals.flatMap(signal => signal.evidenceRefs),
  ]);

  if (facts.signals.length === 0) {
    return {
      sliceRef: facts.sliceRef,
      boundedOutcomeRef: facts.boundedOutcomeRef,
      status: 'unresolved',
      capabilityRequests: [],
      selectionEvidenceRefs,
      missingContextKinds: ['capability_request_signals'],
      unresolvedOutcome: 'require_context',
      authorityEffect: 'none',
    };
  }

  const accumulated = new Map<RoutingCapabilityId, AccumulatedCapabilityRequest>();
  for (const signal of facts.signals) {
    const requested = requestedCapabilityFrom(signal);
    if (!requested) continue;
    const current = accumulated.get(requested.capabilityId);
    if (!current) {
      accumulated.set(requested.capabilityId, {
        requirement: requested.requirement,
        evidenceRefs: new Set([...facts.evidenceRefs, ...signal.evidenceRefs]),
      });
      continue;
    }
    if (requested.requirement === 'required') current.requirement = 'required';
    for (const evidenceRef of facts.evidenceRefs) current.evidenceRefs.add(evidenceRef);
    for (const evidenceRef of signal.evidenceRefs) current.evidenceRefs.add(evidenceRef);
  }

  const capabilityRequests = ROUTING_CAPABILITY_IDS.flatMap(capabilityId => {
    const request = accumulated.get(capabilityId);
    return request
      ? [
          {
            capabilityId,
            requirement: request.requirement,
            evidenceRefs: sortedValues([...request.evidenceRefs]),
          },
        ]
      : [];
  });

  return {
    sliceRef: facts.sliceRef,
    boundedOutcomeRef: facts.boundedOutcomeRef,
    status: 'resolved',
    capabilityRequests,
    selectionEvidenceRefs,
    authorityEffect: 'none',
  };
}

function requestedCapabilityFrom(signal: CapabilityRequestSignalFact): {
  readonly capabilityId: RoutingCapabilityId;
  readonly requirement: 'required' | 'optional';
} | null {
  if (signal.signal === 'explicit_capability') {
    return { capabilityId: signal.capabilityId, requirement: signal.requirement };
  }
  const capabilityId = CAPABILITY_BY_EFFECT[signal.effectId];
  return capabilityId ? { capabilityId, requirement: 'required' } : null;
}

function capabilityRequestFactsFrom(input: unknown): ValidatedCapabilityRequestFacts {
  const material = exactRecord(
    input,
    ['sliceRef', 'boundedOutcomeRef', 'signals', 'evidenceRefs'],
    [],
  );
  const signals = boundedArray(ownValue(material, 'signals')).map(capabilityRequestSignalFrom);
  assertUnique(signals.map(signal => signal.signalRef));
  return {
    sliceRef: valueSafeRef(ownValue(material, 'sliceRef')),
    boundedOutcomeRef: valueSafeRef(ownValue(material, 'boundedOutcomeRef')),
    signals,
    evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
  };
}

function capabilityRequestSignalFrom(value: unknown): CapabilityRequestSignalFact {
  const kindRecord = exactRecord(
    value,
    ['signalRef', 'signal', 'evidenceRefs'],
    ['effectId', 'capabilityId', 'requirement'],
  );
  const signal = enumValue(
    ownValue(kindRecord, 'signal'),
    CAPABILITY_REQUEST_DERIVATION_SIGNALS,
    'material_invalid',
  );

  if (signal === 'requested_effect') {
    const material = exactRecord(value, ['signalRef', 'signal', 'effectId', 'evidenceRefs'], []);
    return {
      signalRef: valueSafeRef(ownValue(material, 'signalRef')),
      signal,
      effectId: enumValue(
        ownValue(material, 'effectId'),
        ROUTING_STANDARD_EFFECT_IDS,
        'effect_invalid',
      ),
      evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
    };
  }

  const material = exactRecord(
    value,
    ['signalRef', 'signal', 'capabilityId', 'requirement', 'evidenceRefs'],
    [],
  );
  return {
    signalRef: valueSafeRef(ownValue(material, 'signalRef')),
    signal,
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
    evidenceRefs: nonEmptyEvidenceRefs(ownValue(material, 'evidenceRefs')),
  };
}

function exactRecord<K extends string>(
  value: unknown,
  requiredKeys: readonly K[],
  optionalKeys: readonly string[],
): Record<PropertyKey, unknown> {
  if (!isPlainRecord(value)) throw new CapabilityRequestDerivationError('material_invalid');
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
    throw new CapabilityRequestDerivationError('material_invalid');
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
    throw new CapabilityRequestDerivationError('ref_invalid');
  }
  return value;
}

function nonEmptyEvidenceRefs(value: unknown): readonly string[] {
  const refs = refArray(value);
  if (refs.length === 0) throw new CapabilityRequestDerivationError('evidence_empty');
  return refs;
}

function refArray(value: unknown): readonly string[] {
  const refs = boundedArray(value).map(valueSafeRef);
  assertUnique(refs);
  return refs;
}

function boundedArray(value: unknown): readonly unknown[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    value.length > MAX_LIST_ITEMS ||
    !hasOnlyDenseCanonicalArrayKeys(value)
  ) {
    throw new CapabilityRequestDerivationError('material_invalid');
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
  reason: CapabilityRequestDerivationErrorReason,
): T {
  if (typeof value !== 'string' || !allowed.some(candidate => candidate === value)) {
    throw new CapabilityRequestDerivationError(reason);
  }
  return value as T;
}

function assertUnique(values: readonly string[]): void {
  if (new Set(values).size !== values.length) {
    throw new CapabilityRequestDerivationError('duplicate_ref');
  }
}

function sortedValues(values: readonly string[]): readonly string[] {
  return [...new Set(values)].sort(compareStrings);
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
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
      throw new CapabilityRequestDerivationError('material_invalid');
    }
    if (active.has(candidate)) throw new CapabilityRequestDerivationError('material_invalid');
    if (completed.has(candidate)) continue;

    const prototype = Reflect.getPrototypeOf(candidate);
    if (prototype !== Object.prototype && prototype !== Array.prototype) {
      throw new CapabilityRequestDerivationError('material_invalid');
    }

    active.add(candidate);
    stack.push({ phase: 'exit', value: candidate, depth: frame.depth });
    const keys = Reflect.ownKeys(candidate);
    visitedEntries += 1 + keys.length;
    if (visitedEntries > MAX_MATERIAL_SCAN_ENTRIES) {
      throw new CapabilityRequestDerivationError('material_invalid');
    }

    for (let index = keys.length - 1; index >= 0; index -= 1) {
      const key = keys[index];
      if (typeof key !== 'string') {
        throw new CapabilityRequestDerivationError('material_invalid');
      }
      const normalizedKey = key.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      if (REPLAYABLE_AUTHORITY_KEYS.has(normalizedKey)) {
        throw new CapabilityRequestDerivationError('replayable_authority_material');
      }
      const descriptor = Reflect.getOwnPropertyDescriptor(candidate, key);
      if (!descriptor || !('value' in descriptor)) {
        throw new CapabilityRequestDerivationError('material_invalid');
      }
      stack.push({ phase: 'enter', value: descriptor.value, depth: frame.depth + 1 });
    }
  }
}

function normalizedDerivationError(error: unknown): CapabilityRequestDerivationError {
  return error instanceof CapabilityRequestDerivationError
    ? error
    : new CapabilityRequestDerivationError('material_invalid');
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (descriptor && 'value' in descriptor) deepFreeze(descriptor.value);
  }
  return Object.freeze(value);
}
