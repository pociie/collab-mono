import {
  EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
  EXECUTION_MODE_TRANSITION_CHECKPOINT_KINDS,
  type AcceptedCurrentExecutionEnvelopeSnapshot,
  type ActualExecutionContextSnapshot,
  type CandidateExecutionEnvelopeSnapshot,
  type ExecutionModeTransitionCheckpointSnapshot,
  type ExecutionModeTransitionReadinessInput,
} from '../domain/execution-routing/index.js';
import {
  runtimeOpaqueReferenceFrom,
  runtimeOpaqueReferenceNamespaceOf,
  type RuntimeOpaqueReference,
  type RuntimeOpaqueReferenceNamespace,
} from '../domain/reference/runtime-opaque-reference.js';
import type {
  BlockedExecutionModeTransitionContextProjection,
  ExecutionModeTransitionContextBlockCode,
  ProjectedExecutionModeTransitionContext,
  ProjectExecutionModeTransitionContext,
  ProjectExecutionModeTransitionContextInput,
} from './ports/inbound/project-execution-mode-transition-context.js';
import {
  ACTUAL_EXECUTION_MODE_CONTEXT_UNAVAILABLE_REASONS,
  type ActualExecutionModeContextReader,
  type ActualExecutionModeContextUnavailableReason,
  type AttestedActualExecutionModeContext,
} from './ports/outbound/actual-execution-mode-context-reader.js';

const MAX_REVISION = 2_147_483_647;
const MAX_REFERENCES = 64;

const INPUT_KEYS = Object.freeze([
  'sessionRef',
  'currentEnvelope',
  'candidateEnvelope',
  'expectedSessionRevision',
  'expectedProjectionRevision',
  'evidenceRefs',
] as const);

const CURRENT_ENVELOPE_KEYS = Object.freeze([
  'envelopeDecisionRef',
  'sessionRef',
  'outcome',
  'selectedMode',
  'requiredActionRefs',
  'authorityEffect',
  'runtimeEffect',
  'zeroGrant',
  'hardSafety',
  'finalEdgeEnforcement',
] as const);

const CANDIDATE_ENVELOPE_KEYS = Object.freeze([
  ...CURRENT_ENVELOPE_KEYS,
  'resolutionCheckpointRef',
  'resolutionSessionRevision',
  'resolutionProjectionRevision',
] as const);

const SOURCE_ATTESTATION_KEYS = Object.freeze([
  'status',
  'sessionRef',
  'canonicalSessionRevision',
  'canonicalProjectionRevision',
  'projectionFreshness',
  'executionContext',
  'checkpoint',
  'evidenceRefs',
] as const);

const SOURCE_UNAVAILABLE_KEYS = Object.freeze(['status', 'reason'] as const);
const EXECUTION_CONTEXT_KEYS = Object.freeze([
  'executionContextRef',
  'sessionRef',
  'envelopeDecisionRef',
  'currentMode',
] as const);
const CHECKPOINT_KEYS = Object.freeze([
  'checkpointRef',
  'checkpointKind',
  'acceptance',
  'safety',
  'sessionRef',
  'executionContextRef',
  'sessionRevision',
  'projectionRevision',
  'evidenceRefs',
] as const);

const ENVELOPE_OUTCOMES = Object.freeze([
  'effective',
  'degraded',
  'require_context',
  'require_approval',
  'blocked',
] as const);

const REQUIRED_ACTION_NAMESPACES = new Set<RuntimeOpaqueReferenceNamespace>([
  'action',
  'capability',
  'decision',
]);

class ProjectionMaterialError extends Error {
  readonly name = 'ProjectionMaterialError';
}

interface NormalizedProjectionInput {
  readonly sessionRef: RuntimeOpaqueReference;
  readonly currentEnvelope: AcceptedCurrentExecutionEnvelopeSnapshot;
  readonly candidateEnvelope: CandidateExecutionEnvelopeSnapshot;
  readonly expectedSessionRevision: number;
  readonly expectedProjectionRevision: number;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

export class ProjectExecutionModeTransitionContextUseCase implements ProjectExecutionModeTransitionContext {
  constructor(private readonly source: ActualExecutionModeContextReader) {}

  async conduct(
    input: ProjectExecutionModeTransitionContextInput,
  ): Promise<ProjectedExecutionModeTransitionContext> {
    let normalizedInput: NormalizedProjectionInput;
    try {
      normalizedInput = projectionInputFrom(input);
    } catch {
      return blocked('material_invalid');
    }

    let sourceMaterial: unknown;
    try {
      sourceMaterial = await this.source.read(
        deepFreeze({ sessionRef: normalizedInput.sessionRef }),
      );
    } catch {
      return blocked('source_unavailable');
    }

    let sourceResult:
      | {
          readonly status: 'unavailable';
          readonly reason: ActualExecutionModeContextUnavailableReason;
        }
      | AttestedActualExecutionModeContext;
    try {
      sourceResult = sourceResultFrom(sourceMaterial);
    } catch {
      return blocked('material_invalid');
    }

    if (sourceResult.status === 'unavailable') {
      return blocked(sourceResult.reason);
    }
    return projectionFrom(normalizedInput, sourceResult);
  }
}

function projectionFrom(
  input: NormalizedProjectionInput,
  source: AttestedActualExecutionModeContext,
): ProjectedExecutionModeTransitionContext {
  if (
    input.currentEnvelope.sessionRef !== input.sessionRef ||
    input.candidateEnvelope.sessionRef !== input.sessionRef ||
    source.sessionRef !== input.sessionRef
  ) {
    return blocked('session_reference_mismatch');
  }
  if (
    source.executionContext.sessionRef !== source.sessionRef ||
    source.executionContext.envelopeDecisionRef !== input.currentEnvelope.envelopeDecisionRef ||
    source.executionContext.currentMode !== input.currentEnvelope.selectedMode
  ) {
    return blocked('execution_context_binding_mismatch');
  }
  if (
    source.checkpoint.sessionRef !== source.sessionRef ||
    source.checkpoint.executionContextRef !== source.executionContext.executionContextRef
  ) {
    return blocked('checkpoint_binding_mismatch');
  }
  if (source.checkpoint.acceptance !== 'accepted') {
    return blocked('checkpoint_not_accepted');
  }
  if (source.checkpoint.safety !== 'safe') {
    return blocked('checkpoint_not_safe');
  }
  if (
    source.canonicalSessionRevision !== input.expectedSessionRevision ||
    source.checkpoint.sessionRevision !== source.canonicalSessionRevision
  ) {
    return blocked('session_revision_stale');
  }
  if (
    source.canonicalProjectionRevision !== input.expectedProjectionRevision ||
    source.checkpoint.projectionRevision !== source.canonicalProjectionRevision
  ) {
    return blocked('projection_revision_stale');
  }
  if (source.projectionFreshness !== 'fresh') {
    return blocked('projection_not_fresh');
  }
  if (
    input.candidateEnvelope.envelopeDecisionRef === input.currentEnvelope.envelopeDecisionRef ||
    input.candidateEnvelope.resolutionCheckpointRef !== source.checkpoint.checkpointRef ||
    input.candidateEnvelope.resolutionSessionRevision !== source.canonicalSessionRevision ||
    input.candidateEnvelope.resolutionProjectionRevision !== source.canonicalProjectionRevision
  ) {
    return blocked('candidate_envelope_not_fresh');
  }

  const readinessInput: ExecutionModeTransitionReadinessInput = {
    currentEnvelope: input.currentEnvelope,
    executionContext: source.executionContext,
    checkpoint: source.checkpoint,
    candidateEnvelope: input.candidateEnvelope,
    currentSessionRevision: source.canonicalSessionRevision,
    expectedSessionRevision: input.expectedSessionRevision,
    currentProjectionRevision: source.canonicalProjectionRevision,
    expectedProjectionRevision: input.expectedProjectionRevision,
    evidenceRefs: orderedReferences([...input.evidenceRefs, ...source.evidenceRefs]),
  };

  return deepFreeze({
    outcome: 'ready',
    readinessInput,
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function projectionInputFrom(value: unknown): NormalizedProjectionInput {
  const seen = new WeakSet<object>();
  const input = exactRecord(value, INPUT_KEYS, seen);
  const evidenceRefs = referencesFrom(input.evidenceRefs, 'evidence', seen, false);
  if (evidenceRefs.length === 0) throw new ProjectionMaterialError();
  return {
    sessionRef: referenceFrom(input.sessionRef, 'session'),
    currentEnvelope: currentEnvelopeFrom(input.currentEnvelope, seen),
    candidateEnvelope: candidateEnvelopeFrom(input.candidateEnvelope, seen),
    expectedSessionRevision: revisionFrom(input.expectedSessionRevision),
    expectedProjectionRevision: revisionFrom(input.expectedProjectionRevision),
    evidenceRefs,
  };
}

function currentEnvelopeFrom(
  value: unknown,
  seen: WeakSet<object>,
): AcceptedCurrentExecutionEnvelopeSnapshot {
  const envelope = exactRecord(value, CURRENT_ENVELOPE_KEYS, seen);
  const requiredActionRefs = referencesFrom(envelope.requiredActionRefs, 'decision', seen, true);
  if (
    envelope.outcome !== 'effective' ||
    requiredActionRefs.length !== 0 ||
    !hasZeroEffectMarkers(envelope)
  ) {
    throw new ProjectionMaterialError();
  }
  return deepFreeze({
    envelopeDecisionRef: referenceFrom(envelope.envelopeDecisionRef, 'decision'),
    sessionRef: referenceFrom(envelope.sessionRef, 'session'),
    outcome: 'effective',
    selectedMode: closedValue(envelope.selectedMode, EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER),
    requiredActionRefs: [] as const,
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function candidateEnvelopeFrom(
  value: unknown,
  seen: WeakSet<object>,
): CandidateExecutionEnvelopeSnapshot {
  const envelope = exactRecord(value, CANDIDATE_ENVELOPE_KEYS, seen);
  const outcome = closedValue(envelope.outcome, ENVELOPE_OUTCOMES);
  const requiredActionRefs = referencesFrom(envelope.requiredActionRefs, 'decision', seen, true);
  if (
    !hasZeroEffectMarkers(envelope) ||
    (outcome === 'effective' && requiredActionRefs.length !== 0) ||
    (outcome !== 'effective' && requiredActionRefs.length === 0)
  ) {
    throw new ProjectionMaterialError();
  }
  return deepFreeze({
    envelopeDecisionRef: referenceFrom(envelope.envelopeDecisionRef, 'decision'),
    sessionRef: referenceFrom(envelope.sessionRef, 'session'),
    resolutionCheckpointRef: referenceFrom(envelope.resolutionCheckpointRef, 'lifecycle'),
    resolutionSessionRevision: revisionFrom(envelope.resolutionSessionRevision),
    resolutionProjectionRevision: revisionFrom(envelope.resolutionProjectionRevision),
    outcome,
    selectedMode: closedValue(envelope.selectedMode, EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER),
    requiredActionRefs,
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function sourceResultFrom(
  value: unknown,
):
  | { readonly status: 'unavailable'; readonly reason: ActualExecutionModeContextUnavailableReason }
  | AttestedActualExecutionModeContext {
  const status = discriminantFrom(value, 'status');
  const seen = new WeakSet<object>();
  if (status === 'unavailable') {
    const unavailable = exactRecord(value, SOURCE_UNAVAILABLE_KEYS, seen);
    return deepFreeze({
      status,
      reason: closedValue(unavailable.reason, ACTUAL_EXECUTION_MODE_CONTEXT_UNAVAILABLE_REASONS),
    });
  }
  if (status !== 'attested') throw new ProjectionMaterialError();
  const source = exactRecord(value, SOURCE_ATTESTATION_KEYS, seen);
  return deepFreeze({
    status,
    sessionRef: referenceFrom(source.sessionRef, 'session'),
    canonicalSessionRevision: revisionFrom(source.canonicalSessionRevision),
    canonicalProjectionRevision: revisionFrom(source.canonicalProjectionRevision),
    projectionFreshness: closedValue(source.projectionFreshness, ['fresh', 'stale'] as const),
    executionContext: executionContextFrom(source.executionContext, seen),
    checkpoint: checkpointFrom(source.checkpoint, seen),
    evidenceRefs: referencesFrom(source.evidenceRefs, 'evidence', seen, false),
  });
}

function executionContextFrom(
  value: unknown,
  seen: WeakSet<object>,
): ActualExecutionContextSnapshot {
  const context = exactRecord(value, EXECUTION_CONTEXT_KEYS, seen);
  return deepFreeze({
    executionContextRef: referenceFrom(context.executionContextRef, 'context'),
    sessionRef: referenceFrom(context.sessionRef, 'session'),
    envelopeDecisionRef: referenceFrom(context.envelopeDecisionRef, 'decision'),
    currentMode: closedValue(context.currentMode, EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER),
  });
}

function checkpointFrom(
  value: unknown,
  seen: WeakSet<object>,
): ExecutionModeTransitionCheckpointSnapshot {
  const checkpoint = exactRecord(value, CHECKPOINT_KEYS, seen);
  return deepFreeze({
    checkpointRef: referenceFrom(checkpoint.checkpointRef, 'lifecycle'),
    checkpointKind: closedValue(
      checkpoint.checkpointKind,
      EXECUTION_MODE_TRANSITION_CHECKPOINT_KINDS,
    ),
    acceptance: closedValue(checkpoint.acceptance, ['accepted', 'rejected'] as const),
    safety: closedValue(checkpoint.safety, ['safe', 'unsafe'] as const),
    sessionRef: referenceFrom(checkpoint.sessionRef, 'session'),
    executionContextRef: referenceFrom(checkpoint.executionContextRef, 'context'),
    sessionRevision: revisionFrom(checkpoint.sessionRevision),
    projectionRevision: revisionFrom(checkpoint.projectionRevision),
    evidenceRefs: referencesFrom(checkpoint.evidenceRefs, 'evidence', seen, false),
  });
}

function exactRecord<const T extends readonly string[]>(
  value: unknown,
  keys: T,
  seen: WeakSet<object>,
): Record<T[number], unknown> {
  try {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new ProjectionMaterialError();
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new ProjectionMaterialError();
    }
    if (seen.has(value)) throw new ProjectionMaterialError();
    seen.add(value);
    const ownKeys = Reflect.ownKeys(value);
    if (
      ownKeys.length !== keys.length ||
      ownKeys.some(key => typeof key !== 'string' || !keys.some(expected => expected === key))
    ) {
      throw new ProjectionMaterialError();
    }
    const record = Object.create(null) as Record<T[number], unknown>;
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw new ProjectionMaterialError();
      }
      record[key as T[number]] = descriptor.value;
    }
    return record;
  } catch (error) {
    if (error instanceof ProjectionMaterialError) throw error;
    throw new ProjectionMaterialError();
  }
}

function discriminantFrom(value: unknown, key: string): unknown {
  try {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new ProjectionMaterialError();
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
      throw new ProjectionMaterialError();
    }
    return descriptor.value;
  } catch (error) {
    if (error instanceof ProjectionMaterialError) throw error;
    throw new ProjectionMaterialError();
  }
}

function referencesFrom(
  value: unknown,
  namespace: 'decision' | 'evidence',
  seen: WeakSet<object>,
  requiredActions: boolean,
): readonly RuntimeOpaqueReference[] {
  try {
    if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
      throw new ProjectionMaterialError();
    }
    if (seen.has(value)) throw new ProjectionMaterialError();
    seen.add(value);
    const lengthDescriptor = Object.getOwnPropertyDescriptor(value, 'length');
    const length = lengthDescriptor?.value;
    if (
      !lengthDescriptor ||
      lengthDescriptor.enumerable ||
      !Number.isSafeInteger(length) ||
      Number(length) < 0 ||
      Number(length) > MAX_REFERENCES
    ) {
      throw new ProjectionMaterialError();
    }
    const expectedKeys = new Set<string>(['length']);
    for (let index = 0; index < Number(length); index += 1) expectedKeys.add(String(index));
    const ownKeys = Reflect.ownKeys(value);
    if (
      ownKeys.length !== expectedKeys.size ||
      ownKeys.some(key => typeof key !== 'string' || !expectedKeys.has(key))
    ) {
      throw new ProjectionMaterialError();
    }
    const references: RuntimeOpaqueReference[] = [];
    for (let index = 0; index < Number(length); index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw new ProjectionMaterialError();
      }
      references.push(
        requiredActions
          ? requiredActionReferenceFrom(descriptor.value)
          : referenceFrom(descriptor.value, namespace),
      );
    }
    return Object.freeze([...new Set(references)].sort());
  } catch (error) {
    if (error instanceof ProjectionMaterialError) throw error;
    throw new ProjectionMaterialError();
  }
}

function requiredActionReferenceFrom(value: unknown): RuntimeOpaqueReference {
  if (typeof value === 'string' && value.startsWith('checkpoint:')) {
    const identifier = value.slice('checkpoint:'.length);
    runtimeOpaqueReferenceFrom(`lifecycle:${identifier}`);
    return value as RuntimeOpaqueReference;
  }
  const reference = runtimeOpaqueReferenceFrom(value);
  if (!REQUIRED_ACTION_NAMESPACES.has(runtimeOpaqueReferenceNamespaceOf(reference))) {
    throw new ProjectionMaterialError();
  }
  return reference;
}

function referenceFrom(
  value: unknown,
  namespace: RuntimeOpaqueReferenceNamespace,
): RuntimeOpaqueReference {
  const reference = runtimeOpaqueReferenceFrom(value);
  if (runtimeOpaqueReferenceNamespaceOf(reference) !== namespace) {
    throw new ProjectionMaterialError();
  }
  return reference;
}

function revisionFrom(value: unknown): number {
  if (!Number.isSafeInteger(value) || Number(value) < 0 || Number(value) > MAX_REVISION) {
    throw new ProjectionMaterialError();
  }
  return Number(value);
}

function closedValue<const T extends readonly string[]>(value: unknown, values: T): T[number] {
  if (typeof value !== 'string' || !values.some(candidate => candidate === value)) {
    throw new ProjectionMaterialError();
  }
  return value as T[number];
}

function hasZeroEffectMarkers(value: Record<string, unknown>): boolean {
  return (
    value.authorityEffect === 'none' &&
    value.runtimeEffect === 'none' &&
    value.zeroGrant === true &&
    value.hardSafety === 'preserved' &&
    value.finalEdgeEnforcement === 'required'
  );
}

function orderedReferences(
  values: readonly RuntimeOpaqueReference[],
): readonly RuntimeOpaqueReference[] {
  return Object.freeze([...new Set(values)].sort());
}

function blocked(
  code: ExecutionModeTransitionContextBlockCode,
): BlockedExecutionModeTransitionContextProjection {
  return deepFreeze({
    outcome: 'blocked',
    code,
    requiredActionRefs: [runtimeOpaqueReferenceFrom(`decision:transition_context.${code}`)],
    evidenceRefs: [runtimeOpaqueReferenceFrom(`evidence:transition_context.${code}`)],
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function deepFreeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  for (const nested of Object.values(value)) deepFreeze(nested);
  return Object.freeze(value);
}
