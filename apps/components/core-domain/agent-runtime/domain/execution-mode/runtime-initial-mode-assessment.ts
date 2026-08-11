import { harnessExecutionModeFrom, type HarnessExecutionMode } from './harness-execution-mode.js';
import {
  RUNTIME_MODE_POLICY_VERSION,
  type RuntimeModePolicyVersion,
} from './runtime-mode-policy.js';
import {
  runtimeOpaqueReferenceFrom,
  runtimeOpaqueReferenceNamespaceOf,
  type RuntimeOpaqueReference,
  type RuntimeOpaqueReferenceNamespace,
} from '../reference/runtime-opaque-reference.js';

export const RUNTIME_INITIAL_MODE_SIGNAL_KINDS = [
  'clarification_or_explanation',
  'sourced_inspection_required',
  'bounded_effect_required',
  'checkpointed_iteration_required',
  'independent_assignments_required',
  'selected_session_control_requested',
  'ambiguous_request',
  'context_missing',
  'hidden_reasoning_unavailable',
] as const;

export type RuntimeInitialModeSignalKind = (typeof RUNTIME_INITIAL_MODE_SIGNAL_KINDS)[number];

export const RUNTIME_MODE_SIGNAL_ORIGIN_KINDS = [
  'explicit_user_request',
  'runtime_observation',
  'tool_result',
  'validation_result',
  'lifecycle_event',
  'human_decision',
  'model_explicit_output',
  'provider_reasoning_summary',
  'provider_exposed_reasoning_trace',
  'hidden_reasoning_availability',
] as const;

export type RuntimeModeSignalOriginKind = (typeof RUNTIME_MODE_SIGNAL_ORIGIN_KINDS)[number];

export const RUNTIME_INITIAL_MODE_SELECTION_EVIDENCE_NAMESPACES = Object.freeze([
  'content',
  'decision',
  'evidence',
  'human',
  'lifecycle',
  'observation',
  'request',
  'tool',
  'validation',
] as const satisfies readonly RuntimeOpaqueReferenceNamespace[]);

export type HiddenReasoningAvailabilityStatus =
  | 'not_exposed_by_provider'
  | 'unavailable'
  | 'withheld_by_provider'
  | 'capture_not_supported';

export interface RuntimeInitialModeSignal {
  readonly kind: RuntimeInitialModeSignalKind;
  readonly originKind: RuntimeModeSignalOriginKind;
  readonly evidenceRef: string;
  readonly subjectRef?: string;
  readonly availabilityStatus?: HiddenReasoningAvailabilityStatus;
}

export type RuntimeModeCandidateProducer =
  | 'rule'
  | 'model_explicit_output'
  | 'provider_reasoning_summary'
  | 'provider_exposed_reasoning_trace'
  | 'agent'
  | 'human';

export interface RuntimeInitialModeCandidate {
  readonly mode: HarnessExecutionMode;
  readonly producer: RuntimeModeCandidateProducer;
  readonly confidence: number;
  readonly evidenceRefs: readonly string[];
}

export interface RuntimeInitialModeAssessmentInput {
  readonly signals: unknown;
  readonly candidate?: unknown;
}

export type RuntimeInitialModeAssessmentReason =
  | 'observable_communication_shape'
  | 'observable_investigation_shape'
  | 'observable_single_task_shape'
  | 'observable_loop_shape'
  | 'observable_orchestration_shape'
  | 'explicit_selected_session_control'
  | 'observable_context_missing'
  | 'observable_shape_ambiguous';

export type SelectedRuntimeInitialModeAssessmentReason = Exclude<
  RuntimeInitialModeAssessmentReason,
  'observable_context_missing' | 'observable_shape_ambiguous'
>;

export type RuntimeInitialModeCandidateDisposition =
  | 'not_provided'
  | 'agrees_with_observable_selection'
  | 'overridden_by_observable_signals'
  | 'insufficient_observable_evidence';

interface RuntimeInitialModeAssessmentBase {
  readonly candidateMode?: HarnessExecutionMode;
  readonly candidateProducer?: RuntimeModeCandidateProducer;
  readonly candidateConfidence?: number;
  readonly candidateEvidenceRefs: readonly string[];
  readonly candidateDisposition: RuntimeInitialModeCandidateDisposition;
  readonly reason: RuntimeInitialModeAssessmentReason;
  readonly selectionEvidenceRefs: readonly string[];
  readonly advisoryEvidenceRefs: readonly string[];
  readonly excludedEvidenceRefs: readonly string[];
  readonly requiredActions: readonly string[];
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly selectionSource: 'deterministic_observable_signals';
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface SelectedRuntimeInitialModeAssessment extends RuntimeInitialModeAssessmentBase {
  readonly status: 'candidate_selected';
  readonly selectedInitialMode: HarnessExecutionMode;
  readonly reason: SelectedRuntimeInitialModeAssessmentReason;
}

export interface UnresolvedRuntimeInitialModeAssessment extends RuntimeInitialModeAssessmentBase {
  readonly status: 'require_context';
  readonly fallbackMode: 'communication';
  readonly reason: 'observable_context_missing' | 'observable_shape_ambiguous';
}

export type RuntimeInitialModeAssessmentSnapshot =
  | SelectedRuntimeInitialModeAssessment
  | UnresolvedRuntimeInitialModeAssessment;

export type RuntimeInitialModeAssessmentErrorReason =
  | 'signal_material_invalid'
  | 'candidate_material_invalid'
  | 'snapshot_material_invalid';

export class RuntimeInitialModeAssessmentError extends Error {
  readonly name = 'RuntimeInitialModeAssessmentError';
  readonly wouldBlock = true;

  constructor(readonly reason: RuntimeInitialModeAssessmentErrorReason) {
    super(`runtime initial mode assessment blocked: ${reason}`);
  }
}

const MODE_BY_SIGNAL_KIND: Readonly<
  Partial<Record<RuntimeInitialModeSignalKind, HarnessExecutionMode>>
> = Object.freeze({
  clarification_or_explanation: 'communication',
  sourced_inspection_required: 'investigation',
  bounded_effect_required: 'single_task',
  checkpointed_iteration_required: 'loop',
  independent_assignments_required: 'orchestration',
  selected_session_control_requested: 'session_control',
});

const REASON_BY_MODE: Readonly<
  Record<HarnessExecutionMode, SelectedRuntimeInitialModeAssessmentReason>
> = Object.freeze({
  communication: 'observable_communication_shape',
  investigation: 'observable_investigation_shape',
  single_task: 'observable_single_task_shape',
  loop: 'observable_loop_shape',
  orchestration: 'observable_orchestration_shape',
  session_control: 'explicit_selected_session_control',
});

const MODE_PRECEDENCE: readonly HarnessExecutionMode[] = Object.freeze([
  'session_control',
  'orchestration',
  'loop',
  'single_task',
  'investigation',
  'communication',
]);

const CANDIDATE_PRODUCERS: readonly RuntimeModeCandidateProducer[] = Object.freeze([
  'rule',
  'model_explicit_output',
  'provider_reasoning_summary',
  'provider_exposed_reasoning_trace',
  'agent',
  'human',
]);

const HIDDEN_REASONING_AVAILABILITY_STATUSES: readonly HiddenReasoningAvailabilityStatus[] =
  Object.freeze([
    'not_exposed_by_provider',
    'unavailable',
    'withheld_by_provider',
    'capture_not_supported',
  ]);

const ADVISORY_ORIGINS: readonly RuntimeModeSignalOriginKind[] = Object.freeze([
  'model_explicit_output',
  'provider_reasoning_summary',
  'provider_exposed_reasoning_trace',
]);

export class RuntimeInitialModeAssessmentPolicy {
  assess(input: RuntimeInitialModeAssessmentInput): RuntimeInitialModeAssessmentSnapshot {
    const signals = signalsFrom(input.signals);
    const candidate = candidateFrom(input.candidate);
    const hiddenReasoningSignals = signals.filter(
      signal => signal.kind === 'hidden_reasoning_unavailable',
    );
    const advisorySignals = signals.filter(
      signal => signal.kind !== 'hidden_reasoning_unavailable' && isAdvisory(signal.originKind),
    );
    const observableSignals = signals.filter(
      signal => signal.kind !== 'hidden_reasoning_unavailable' && !isAdvisory(signal.originKind),
    );
    const selectableSignals = observableSignals.filter(signal => MODE_BY_SIGNAL_KIND[signal.kind]);
    const contextMissing = observableSignals.some(signal => signal.kind === 'context_missing');
    const requestAmbiguous = observableSignals.some(signal => signal.kind === 'ambiguous_request');

    if (contextMissing || requestAmbiguous || selectableSignals.length === 0) {
      return freezeAssessment({
        status: 'require_context',
        fallbackMode: 'communication',
        ...candidateFields(candidate, 'insufficient_observable_evidence'),
        reason: contextMissing ? 'observable_context_missing' : 'observable_shape_ambiguous',
        selectionEvidenceRefs: [],
        advisoryEvidenceRefs: sortedRefs(advisorySignals.map(signal => signal.evidenceRef)),
        excludedEvidenceRefs: sortedRefs(hiddenReasoningSignals.map(signal => signal.evidenceRef)),
        requiredActions: ['provide_observable_request_shape'],
        policyVersion: RUNTIME_MODE_POLICY_VERSION,
        selectionSource: 'deterministic_observable_signals',
        zeroGrant: true,
        hardSafety: 'preserved',
        finalEdgeEnforcement: 'required',
      });
    }

    const selectedInitialMode = MODE_PRECEDENCE.find(mode =>
      selectableSignals.some(signal => MODE_BY_SIGNAL_KIND[signal.kind] === mode),
    );
    if (!selectedInitialMode) {
      throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
    }

    const disposition: RuntimeInitialModeCandidateDisposition = !candidate
      ? 'not_provided'
      : candidate.mode === selectedInitialMode
        ? 'agrees_with_observable_selection'
        : 'overridden_by_observable_signals';

    return freezeAssessment({
      status: 'candidate_selected',
      selectedInitialMode,
      ...candidateFields(candidate, disposition),
      reason: REASON_BY_MODE[selectedInitialMode],
      selectionEvidenceRefs: sortedRefs(selectableSignals.map(signal => signal.evidenceRef)),
      advisoryEvidenceRefs: sortedRefs(advisorySignals.map(signal => signal.evidenceRef)),
      excludedEvidenceRefs: sortedRefs(hiddenReasoningSignals.map(signal => signal.evidenceRef)),
      requiredActions: [],
      policyVersion: RUNTIME_MODE_POLICY_VERSION,
      selectionSource: 'deterministic_observable_signals',
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  }

  validateSnapshot(input: unknown): RuntimeInitialModeAssessmentSnapshot {
    return validateRuntimeInitialModeAssessmentSnapshot(input);
  }
}

export function validateRuntimeInitialModeAssessmentSnapshot(
  input: unknown,
): RuntimeInitialModeAssessmentSnapshot {
  try {
    return freezeAssessment(snapshotFrom(input));
  } catch (error) {
    if (
      error instanceof RuntimeInitialModeAssessmentError &&
      error.reason === 'snapshot_material_invalid'
    ) {
      throw error;
    }
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
}

function snapshotFrom(value: unknown): RuntimeInitialModeAssessmentSnapshot {
  if (!isPlainRecord(value)) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  const status = ownValue(value, 'status');
  const disposition = ownValue(value, 'candidateDisposition');
  const reason = ownValue(value, 'reason');
  const candidateEvidenceRefs = snapshotRefsFrom(ownValue(value, 'candidateEvidenceRefs'));
  const selectionEvidenceRefs = snapshotSelectionRefsFrom(ownValue(value, 'selectionEvidenceRefs'));
  const advisoryEvidenceRefs = snapshotRefsFrom(ownValue(value, 'advisoryEvidenceRefs'));
  const excludedEvidenceRefs = snapshotRefsFrom(ownValue(value, 'excludedEvidenceRefs'));
  const requiredActions = stringArrayFrom(ownValue(value, 'requiredActions'));
  if (
    typeof disposition !== 'string' ||
    !(
      [
        'not_provided',
        'agrees_with_observable_selection',
        'overridden_by_observable_signals',
        'insufficient_observable_evidence',
      ] as const
    ).includes(disposition as RuntimeInitialModeCandidateDisposition) ||
    typeof reason !== 'string' ||
    ownValue(value, 'policyVersion') !== RUNTIME_MODE_POLICY_VERSION ||
    ownValue(value, 'selectionSource') !== 'deterministic_observable_signals' ||
    ownValue(value, 'zeroGrant') !== true ||
    ownValue(value, 'hardSafety') !== 'preserved' ||
    ownValue(value, 'finalEdgeEnforcement') !== 'required'
  ) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }

  const candidate = snapshotCandidateFrom(value, candidateEvidenceRefs);
  if (candidate ? disposition === 'not_provided' : disposition !== 'not_provided') {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  const common = {
    ...(candidate ?? {}),
    candidateEvidenceRefs,
    candidateDisposition: disposition as RuntimeInitialModeCandidateDisposition,
    selectionEvidenceRefs,
    advisoryEvidenceRefs,
    excludedEvidenceRefs,
    requiredActions,
    policyVersion: RUNTIME_MODE_POLICY_VERSION,
    selectionSource: 'deterministic_observable_signals' as const,
    zeroGrant: true as const,
    hardSafety: 'preserved' as const,
    finalEdgeEnforcement: 'required' as const,
  };

  if (status === 'require_context') {
    if (
      !hasExactAssessmentKeys(value, 'fallbackMode', Boolean(candidate)) ||
      ownValue(value, 'fallbackMode') !== 'communication' ||
      (reason !== 'observable_context_missing' && reason !== 'observable_shape_ambiguous') ||
      disposition !== (candidate ? 'insufficient_observable_evidence' : 'not_provided') ||
      selectionEvidenceRefs.length !== 0 ||
      !sameStrings(requiredActions, ['provide_observable_request_shape'])
    ) {
      throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
    }
    return {
      status,
      fallbackMode: 'communication',
      ...common,
      reason,
    };
  }

  const selectedInitialMode = harnessModeFromSnapshot(ownValue(value, 'selectedInitialMode'));
  if (
    status !== 'candidate_selected' ||
    !hasExactAssessmentKeys(value, 'selectedInitialMode', Boolean(candidate)) ||
    reason !== REASON_BY_MODE[selectedInitialMode] ||
    disposition === 'insufficient_observable_evidence' ||
    disposition !==
      (candidate
        ? candidate.candidateMode === selectedInitialMode
          ? 'agrees_with_observable_selection'
          : 'overridden_by_observable_signals'
        : 'not_provided') ||
    selectionEvidenceRefs.length === 0 ||
    requiredActions.length !== 0
  ) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  return {
    status,
    selectedInitialMode,
    ...common,
    reason: reason as SelectedRuntimeInitialModeAssessmentReason,
  };
}

function snapshotCandidateFrom(
  value: Record<PropertyKey, unknown>,
  evidenceRefs: readonly string[],
):
  | {
      readonly candidateMode: HarnessExecutionMode;
      readonly candidateProducer: RuntimeModeCandidateProducer;
      readonly candidateConfidence: number;
    }
  | undefined {
  const mode = ownValue(value, 'candidateMode');
  const producer = ownValue(value, 'candidateProducer');
  const confidence = ownValue(value, 'candidateConfidence');
  const candidatePresent =
    mode !== undefined ||
    producer !== undefined ||
    confidence !== undefined ||
    evidenceRefs.length > 0;
  if (!candidatePresent) return undefined;
  if (
    typeof producer !== 'string' ||
    !CANDIDATE_PRODUCERS.includes(producer as RuntimeModeCandidateProducer) ||
    typeof confidence !== 'number' ||
    !Number.isFinite(confidence) ||
    confidence < 0 ||
    confidence > 1 ||
    evidenceRefs.length === 0
  ) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  return {
    candidateMode: harnessModeFromSnapshot(mode),
    candidateProducer: producer as RuntimeModeCandidateProducer,
    candidateConfidence: confidence,
  };
}

function harnessModeFromSnapshot(value: unknown): HarnessExecutionMode {
  try {
    return harnessExecutionModeFrom(value);
  } catch {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
}

function signalsFrom(value: unknown): readonly RuntimeInitialModeSignal[] {
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }
  const signals = value.map(signalFrom);
  if (new Set(signals.map(signal => signal.evidenceRef)).size !== signals.length) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }
  return signals;
}

function signalFrom(value: unknown): RuntimeInitialModeSignal {
  if (
    !isPlainRecord(value) ||
    !hasOnlyKeys(value, ['kind', 'originKind', 'evidenceRef', 'subjectRef', 'availabilityStatus'])
  ) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }
  const kind = ownValue(value, 'kind');
  const originKind = ownValue(value, 'originKind');
  const evidenceRef = opaqueRefFrom(ownValue(value, 'evidenceRef'), 'signal_material_invalid');
  const subjectRefValue = ownValue(value, 'subjectRef');
  const availabilityStatusValue = ownValue(value, 'availabilityStatus');
  if (
    typeof kind !== 'string' ||
    !RUNTIME_INITIAL_MODE_SIGNAL_KINDS.some(candidate => candidate === kind) ||
    typeof originKind !== 'string' ||
    !RUNTIME_MODE_SIGNAL_ORIGIN_KINDS.some(candidate => candidate === originKind)
  ) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }

  const subjectRef =
    subjectRefValue === undefined
      ? undefined
      : opaqueRefFrom(subjectRefValue, 'signal_material_invalid');

  const availabilityStatus =
    availabilityStatusValue === undefined
      ? undefined
      : hiddenReasoningAvailabilityStatusFrom(availabilityStatusValue);
  assertSignalSemantics({
    kind: kind as RuntimeInitialModeSignalKind,
    originKind: originKind as RuntimeModeSignalOriginKind,
    evidenceRef,
    subjectRef,
    availabilityStatus,
  });

  return {
    kind: kind as RuntimeInitialModeSignalKind,
    originKind: originKind as RuntimeModeSignalOriginKind,
    evidenceRef,
    ...(subjectRef ? { subjectRef } : {}),
    ...(availabilityStatus ? { availabilityStatus } : {}),
  };
}

function assertSignalSemantics(input: {
  readonly kind: RuntimeInitialModeSignalKind;
  readonly originKind: RuntimeModeSignalOriginKind;
  readonly evidenceRef: RuntimeOpaqueReference;
  readonly subjectRef?: string;
  readonly availabilityStatus?: HiddenReasoningAvailabilityStatus;
}): void {
  if (input.kind === 'hidden_reasoning_unavailable') {
    if (input.originKind !== 'hidden_reasoning_availability' || !input.availabilityStatus) {
      throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
    }
    return;
  }
  if (
    input.originKind === 'hidden_reasoning_availability' ||
    input.availabilityStatus !== undefined
  ) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }
  if (
    input.kind === 'selected_session_control_requested' &&
    (!input.subjectRef ||
      (input.originKind !== 'explicit_user_request' && input.originKind !== 'human_decision'))
  ) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }
  if (
    MODE_BY_SIGNAL_KIND[input.kind] &&
    !isAdvisory(input.originKind) &&
    !isSelectionEvidenceReference(input.evidenceRef)
  ) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }
}

function candidateFrom(value: unknown): RuntimeInitialModeCandidate | undefined {
  if (value === undefined) return undefined;
  if (
    !isPlainRecord(value) ||
    !hasExactKeys(value, ['mode', 'producer', 'confidence', 'evidenceRefs'])
  ) {
    throw new RuntimeInitialModeAssessmentError('candidate_material_invalid');
  }
  let mode: HarnessExecutionMode;
  try {
    mode = harnessExecutionModeFrom(ownValue(value, 'mode'));
  } catch {
    throw new RuntimeInitialModeAssessmentError('candidate_material_invalid');
  }
  const producer = ownValue(value, 'producer');
  const confidence = ownValue(value, 'confidence');
  const evidenceRefs = opaqueRefsFrom(ownValue(value, 'evidenceRefs'));
  if (
    typeof producer !== 'string' ||
    !CANDIDATE_PRODUCERS.some(candidate => candidate === producer) ||
    typeof confidence !== 'number' ||
    !Number.isFinite(confidence) ||
    confidence < 0 ||
    confidence > 1
  ) {
    throw new RuntimeInitialModeAssessmentError('candidate_material_invalid');
  }
  return {
    mode,
    producer: producer as RuntimeModeCandidateProducer,
    confidence,
    evidenceRefs,
  };
}

function candidateFields(
  candidate: RuntimeInitialModeCandidate | undefined,
  disposition: RuntimeInitialModeCandidateDisposition,
): Pick<
  RuntimeInitialModeAssessmentSnapshot,
  | 'candidateMode'
  | 'candidateProducer'
  | 'candidateConfidence'
  | 'candidateEvidenceRefs'
  | 'candidateDisposition'
> {
  return {
    ...(candidate
      ? {
          candidateMode: candidate.mode,
          candidateProducer: candidate.producer,
          candidateConfidence: candidate.confidence,
        }
      : {}),
    candidateEvidenceRefs: candidate ? candidate.evidenceRefs : [],
    candidateDisposition: candidate ? disposition : 'not_provided',
  };
}

function hiddenReasoningAvailabilityStatusFrom(value: unknown): HiddenReasoningAvailabilityStatus {
  if (
    typeof value !== 'string' ||
    !HIDDEN_REASONING_AVAILABILITY_STATUSES.some(status => status === value)
  ) {
    throw new RuntimeInitialModeAssessmentError('signal_material_invalid');
  }
  return value as HiddenReasoningAvailabilityStatus;
}

function opaqueRefsFrom(value: unknown): readonly string[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    value.length === 0
  ) {
    throw new RuntimeInitialModeAssessmentError('candidate_material_invalid');
  }
  const refs = value.map(item => opaqueRefFrom(item, 'candidate_material_invalid'));
  if (new Set(refs).size !== refs.length) {
    throw new RuntimeInitialModeAssessmentError('candidate_material_invalid');
  }
  return sortedRefs(refs);
}

function opaqueRefFrom(
  value: unknown,
  reason: RuntimeInitialModeAssessmentErrorReason,
): RuntimeOpaqueReference {
  try {
    return runtimeOpaqueReferenceFrom(value);
  } catch {
    throw new RuntimeInitialModeAssessmentError(reason);
  }
}

function snapshotRefsFrom(value: unknown): readonly string[] {
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  const refs = value.map(item => opaqueRefFrom(item, 'snapshot_material_invalid'));
  if (new Set(refs).size !== refs.length) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  return sortedRefs(refs);
}

function snapshotSelectionRefsFrom(value: unknown): readonly string[] {
  const refs = snapshotRefsFrom(value) as readonly RuntimeOpaqueReference[];
  if (refs.some(reference => !isSelectionEvidenceReference(reference))) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  return refs;
}

function isSelectionEvidenceReference(reference: RuntimeOpaqueReference): boolean {
  const namespace = runtimeOpaqueReferenceNamespaceOf(reference);
  return RUNTIME_INITIAL_MODE_SELECTION_EVIDENCE_NAMESPACES.some(
    candidate => candidate === namespace,
  );
}

function stringArrayFrom(value: unknown): readonly string[] {
  if (
    !Array.isArray(value) ||
    Reflect.getPrototypeOf(value) !== Array.prototype ||
    value.some(item => typeof item !== 'string') ||
    new Set(value).size !== value.length
  ) {
    throw new RuntimeInitialModeAssessmentError('snapshot_material_invalid');
  }
  return [...value] as string[];
}

function sameStrings(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function sortedRefs(refs: readonly string[]): readonly string[] {
  return [...refs].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
}

function isAdvisory(originKind: RuntimeModeSignalOriginKind): boolean {
  return ADVISORY_ORIGINS.some(origin => origin === originKind);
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

function hasOnlyKeys(record: object, allowed: readonly string[]): boolean {
  return Reflect.ownKeys(record).every(
    key => typeof key === 'string' && allowed.some(candidate => candidate === key),
  );
}

function hasExactKeys(record: object, expected: readonly string[]): boolean {
  const actual = Reflect.ownKeys(record);
  return (
    actual.length === expected.length &&
    actual.every(key =>
      typeof key === 'string' ? expected.some(candidate => candidate === key) : false,
    )
  );
}

function hasExactAssessmentKeys(
  record: object,
  statusSpecificKey: 'selectedInitialMode' | 'fallbackMode',
  candidatePresent: boolean,
): boolean {
  return hasExactKeys(record, [
    'status',
    statusSpecificKey,
    ...(candidatePresent ? ['candidateMode', 'candidateProducer', 'candidateConfidence'] : []),
    'candidateEvidenceRefs',
    'candidateDisposition',
    'reason',
    'selectionEvidenceRefs',
    'advisoryEvidenceRefs',
    'excludedEvidenceRefs',
    'requiredActions',
    'policyVersion',
    'selectionSource',
    'zeroGrant',
    'hardSafety',
    'finalEdgeEnforcement',
  ]);
}

function freezeAssessment(
  snapshot: RuntimeInitialModeAssessmentSnapshot,
): RuntimeInitialModeAssessmentSnapshot {
  return Object.freeze({
    ...snapshot,
    candidateEvidenceRefs: Object.freeze([...snapshot.candidateEvidenceRefs]),
    selectionEvidenceRefs: Object.freeze([...snapshot.selectionEvidenceRefs]),
    advisoryEvidenceRefs: Object.freeze([...snapshot.advisoryEvidenceRefs]),
    excludedEvidenceRefs: Object.freeze([...snapshot.excludedEvidenceRefs]),
    requiredActions: Object.freeze([...snapshot.requiredActions]),
  });
}
