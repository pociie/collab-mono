import {
  runtimeOpaqueReferenceFrom,
  runtimeOpaqueReferenceNamespaceOf,
  type RuntimeOpaqueReference,
} from '../reference/runtime-opaque-reference.js';
import {
  assessExecutionModeReassessment,
  EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
  type ExecutionModeReassessmentDecisionAction,
  type ExecutionModeReassessmentPolicyCode,
  type ExecutionModeReassessmentPrimaryMode,
} from './execution-mode-reassessment-policy.js';

const MAX_REVISION = 2_147_483_647;
const MAX_REFERENCES = 64;

export const EXECUTION_MODE_TRANSITION_READINESS_OUTCOMES = Object.freeze([
  'allow',
  'degraded',
  'require_context',
  'require_approval',
  'blocked',
] as const);

export type ExecutionModeTransitionReadinessOutcome =
  (typeof EXECUTION_MODE_TRANSITION_READINESS_OUTCOMES)[number];

export const EXECUTION_MODE_TRANSITION_CHECKPOINT_KINDS = Object.freeze([
  'activation',
  'output',
  'validation',
  'pre_fan_in',
  'post_fan_in',
  'pause',
  'recovery',
  'delivery',
  'manual',
  'close',
] as const);

export type ExecutionModeTransitionCheckpointKind =
  (typeof EXECUTION_MODE_TRANSITION_CHECKPOINT_KINDS)[number];

export const EXECUTION_MODE_TRANSITION_READINESS_POLICY_CODES = Object.freeze([
  'transition_ready',
  'transition_ready_degraded',
  'candidate_context_required',
  'candidate_approval_required',
  'candidate_blocked',
  'candidate_envelope_not_fresh',
  'envelope_session_mismatch',
  'execution_context_mismatch',
  'checkpoint_session_mismatch',
  'checkpoint_context_mismatch',
  'checkpoint_not_accepted',
  'checkpoint_not_safe',
  'checkpoint_terminal',
  'session_revision_stale',
  'projection_revision_stale',
  'transition_not_adjacent',
  'reassessment_unresolved',
  'reassessment_blocked',
] as const);

export type ExecutionModeTransitionReadinessPolicyCode =
  (typeof EXECUTION_MODE_TRANSITION_READINESS_POLICY_CODES)[number];

export type ExecutionModeTransitionEnvelopeOutcome =
  | 'effective'
  | 'degraded'
  | 'require_context'
  | 'require_approval'
  | 'blocked';

export interface AcceptedCurrentExecutionEnvelopeSnapshot {
  readonly envelopeDecisionRef: RuntimeOpaqueReference;
  readonly sessionRef: RuntimeOpaqueReference;
  readonly outcome: 'effective';
  readonly selectedMode: ExecutionModeReassessmentPrimaryMode;
  readonly requiredActionRefs: readonly [];
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface CandidateExecutionEnvelopeSnapshot {
  readonly envelopeDecisionRef: RuntimeOpaqueReference;
  readonly sessionRef: RuntimeOpaqueReference;
  readonly resolutionCheckpointRef: RuntimeOpaqueReference;
  readonly resolutionSessionRevision: number;
  readonly resolutionProjectionRevision: number;
  readonly outcome: ExecutionModeTransitionEnvelopeOutcome;
  readonly selectedMode: ExecutionModeReassessmentPrimaryMode;
  readonly requiredActionRefs: readonly RuntimeOpaqueReference[];
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface ActualExecutionContextSnapshot {
  readonly executionContextRef: RuntimeOpaqueReference;
  readonly sessionRef: RuntimeOpaqueReference;
  readonly envelopeDecisionRef: RuntimeOpaqueReference;
  readonly currentMode: ExecutionModeReassessmentPrimaryMode;
}

export interface ExecutionModeTransitionCheckpointSnapshot {
  readonly checkpointRef: RuntimeOpaqueReference;
  readonly checkpointKind: ExecutionModeTransitionCheckpointKind;
  readonly acceptance: 'accepted' | 'rejected';
  readonly safety: 'safe' | 'unsafe';
  readonly sessionRef: RuntimeOpaqueReference;
  readonly executionContextRef: RuntimeOpaqueReference;
  readonly sessionRevision: number;
  readonly projectionRevision: number;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

export interface ExecutionModeTransitionReadinessInput {
  readonly currentEnvelope: AcceptedCurrentExecutionEnvelopeSnapshot;
  readonly executionContext: ActualExecutionContextSnapshot;
  readonly checkpoint: ExecutionModeTransitionCheckpointSnapshot;
  readonly candidateEnvelope: CandidateExecutionEnvelopeSnapshot;
  readonly currentSessionRevision: number;
  readonly expectedSessionRevision: number;
  readonly currentProjectionRevision: number;
  readonly expectedProjectionRevision: number;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

export interface ExecutionModeTransitionReadinessDecisionSnapshot {
  readonly outcome: ExecutionModeTransitionReadinessOutcome;
  readonly policyCode: ExecutionModeTransitionReadinessPolicyCode;
  readonly sessionRef?: RuntimeOpaqueReference;
  readonly currentEnvelopeDecisionRef?: RuntimeOpaqueReference;
  readonly candidateEnvelopeDecisionRef?: RuntimeOpaqueReference;
  readonly executionContextRef?: RuntimeOpaqueReference;
  readonly checkpointRef?: RuntimeOpaqueReference;
  readonly currentMode?: ExecutionModeReassessmentPrimaryMode;
  readonly targetMode?: ExecutionModeReassessmentPrimaryMode;
  readonly decisionAction?: Exclude<ExecutionModeReassessmentDecisionAction, 'none'>;
  readonly reassessmentPolicyCode?: ExecutionModeReassessmentPolicyCode;
  readonly requiredActionRefs: readonly RuntimeOpaqueReference[];
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
  readonly fullCompletionClaim: 'not_authorized' | 'prohibited';
  readonly authorityEffect: 'none';
  readonly runtimeEffect: 'none';
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export type ExecutionModeTransitionReadinessPolicyErrorReason =
  | 'material_invalid'
  | 'current_envelope_invalid'
  | 'execution_context_invalid'
  | 'checkpoint_invalid'
  | 'candidate_envelope_invalid'
  | 'revision_invalid'
  | 'evidence_invalid';

export class ExecutionModeTransitionReadinessPolicyError extends Error {
  readonly name = 'ExecutionModeTransitionReadinessPolicyError';
  readonly wouldBlock = true;
  readonly authorityEffect = 'none';
  readonly runtimeEffect = 'none';
  readonly zeroGrant = true;
  readonly hardSafety = 'preserved';
  readonly finalEdgeEnforcement = 'required';

  constructor(readonly reason: ExecutionModeTransitionReadinessPolicyErrorReason) {
    super(`execution mode transition readiness blocked: ${reason}`);
  }
}

interface NormalizedReadinessInput {
  readonly currentEnvelope: AcceptedCurrentExecutionEnvelopeSnapshot;
  readonly executionContext: ActualExecutionContextSnapshot;
  readonly checkpoint: ExecutionModeTransitionCheckpointSnapshot;
  readonly candidateEnvelope: NormalizedCandidateExecutionEnvelopeSnapshot;
  readonly currentSessionRevision: number;
  readonly expectedSessionRevision: number;
  readonly currentProjectionRevision: number;
  readonly expectedProjectionRevision: number;
  readonly evidenceRefs: readonly RuntimeOpaqueReference[];
}

interface NormalizedCandidateExecutionEnvelopeSnapshot extends Omit<
  CandidateExecutionEnvelopeSnapshot,
  'resolutionCheckpointRef' | 'resolutionSessionRevision' | 'resolutionProjectionRevision'
> {
  readonly freshnessAttested: boolean;
  readonly resolutionCheckpointRef?: RuntimeOpaqueReference;
  readonly resolutionSessionRevision?: number;
  readonly resolutionProjectionRevision?: number;
}

const INPUT_KEYS = Object.freeze([
  'currentEnvelope',
  'executionContext',
  'checkpoint',
  'candidateEnvelope',
  'currentSessionRevision',
  'expectedSessionRevision',
  'currentProjectionRevision',
  'expectedProjectionRevision',
  'evidenceRefs',
] as const);

const ENVELOPE_KEYS = Object.freeze([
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
  ...ENVELOPE_KEYS,
  'resolutionCheckpointRef',
  'resolutionSessionRevision',
  'resolutionProjectionRevision',
] as const);

const CANDIDATE_FRESHNESS_KEYS = Object.freeze([
  'resolutionCheckpointRef',
  'resolutionSessionRevision',
  'resolutionProjectionRevision',
] as const);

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

const TERMINAL_CHECKPOINT_KINDS = new Set<ExecutionModeTransitionCheckpointKind>([
  'delivery',
  'close',
]);

const REQUIRED_ACTION_REFERENCE_NAMESPACES = Object.freeze([
  'action',
  'checkpoint',
  'capability',
  'decision',
] as const);

const FAILURE_ACTION_REFS = Object.freeze({
  candidate_envelope_not_fresh: decisionRef('transition_readiness.candidate_envelope_not_fresh'),
  envelope_session_mismatch: decisionRef('transition_readiness.envelope_session_mismatch'),
  execution_context_mismatch: decisionRef('transition_readiness.execution_context_mismatch'),
  checkpoint_session_mismatch: decisionRef('transition_readiness.checkpoint_session_mismatch'),
  checkpoint_context_mismatch: decisionRef('transition_readiness.checkpoint_context_mismatch'),
  checkpoint_not_accepted: decisionRef('transition_readiness.checkpoint_not_accepted'),
  checkpoint_not_safe: decisionRef('transition_readiness.checkpoint_not_safe'),
  checkpoint_terminal: decisionRef('transition_readiness.checkpoint_terminal'),
  session_revision_stale: decisionRef('transition_readiness.session_revision_stale'),
  projection_revision_stale: decisionRef('transition_readiness.projection_revision_stale'),
  transition_not_adjacent: decisionRef('transition_readiness.transition_not_adjacent'),
  reassessment_unresolved: decisionRef('transition_readiness.reassessment_unresolved'),
  reassessment_blocked: decisionRef('transition_readiness.reassessment_blocked'),
} as const satisfies Partial<
  Record<ExecutionModeTransitionReadinessPolicyCode, RuntimeOpaqueReference>
>);

export class ExecutionModeTransitionReadinessPolicy {
  evaluate(input: unknown): ExecutionModeTransitionReadinessDecisionSnapshot {
    try {
      return readinessDecisionFrom(normalizedInputFrom(input));
    } catch (error) {
      if (error instanceof ExecutionModeTransitionReadinessPolicyError) throw error;
      throw new ExecutionModeTransitionReadinessPolicyError('material_invalid');
    }
  }
}

export function evaluateExecutionModeTransitionReadiness(
  input: unknown,
): ExecutionModeTransitionReadinessDecisionSnapshot {
  return new ExecutionModeTransitionReadinessPolicy().evaluate(input);
}

function readinessDecisionFrom(
  input: NormalizedReadinessInput,
): ExecutionModeTransitionReadinessDecisionSnapshot {
  const facts = decisionFactsFrom(input);

  if (input.currentEnvelope.sessionRef !== input.executionContext.sessionRef) {
    return failureDecision('envelope_session_mismatch', facts, input);
  }
  if (input.candidateEnvelope.sessionRef !== input.currentEnvelope.sessionRef) {
    return failureDecision('envelope_session_mismatch', facts, input);
  }
  if (input.candidateEnvelope.envelopeDecisionRef === input.currentEnvelope.envelopeDecisionRef) {
    return failureDecision('candidate_envelope_not_fresh', facts, input);
  }
  if (
    input.executionContext.envelopeDecisionRef !== input.currentEnvelope.envelopeDecisionRef ||
    input.executionContext.currentMode !== input.currentEnvelope.selectedMode
  ) {
    return failureDecision('execution_context_mismatch', facts, input);
  }
  if (input.checkpoint.sessionRef !== input.currentEnvelope.sessionRef) {
    return failureDecision('checkpoint_session_mismatch', facts, input);
  }
  if (input.checkpoint.executionContextRef !== input.executionContext.executionContextRef) {
    return failureDecision('checkpoint_context_mismatch', facts, input);
  }
  if (input.checkpoint.acceptance !== 'accepted') {
    return failureDecision('checkpoint_not_accepted', facts, input);
  }
  if (input.checkpoint.safety !== 'safe') {
    return failureDecision('checkpoint_not_safe', facts, input);
  }
  if (TERMINAL_CHECKPOINT_KINDS.has(input.checkpoint.checkpointKind)) {
    return failureDecision('checkpoint_terminal', facts, input);
  }
  if (
    input.currentSessionRevision !== input.expectedSessionRevision ||
    input.currentSessionRevision !== input.checkpoint.sessionRevision
  ) {
    return failureDecision('session_revision_stale', facts, input);
  }
  if (
    input.currentProjectionRevision !== input.expectedProjectionRevision ||
    input.currentProjectionRevision !== input.checkpoint.projectionRevision
  ) {
    return failureDecision('projection_revision_stale', facts, input);
  }
  if (
    !input.candidateEnvelope.freshnessAttested ||
    input.candidateEnvelope.resolutionCheckpointRef !== input.checkpoint.checkpointRef ||
    input.candidateEnvelope.resolutionSessionRevision !== input.currentSessionRevision ||
    input.candidateEnvelope.resolutionSessionRevision !== input.expectedSessionRevision ||
    input.candidateEnvelope.resolutionProjectionRevision !== input.currentProjectionRevision ||
    input.candidateEnvelope.resolutionProjectionRevision !== input.expectedProjectionRevision
  ) {
    return failureDecision('candidate_envelope_not_fresh', facts, input);
  }

  const reassessment = assessExecutionModeReassessment({
    checkpointKind: 'active_reassessment',
    requestedAction: 'reassess',
    currentMode: input.currentEnvelope.selectedMode,
    requestedMode: input.candidateEnvelope.selectedMode,
    sessionRef: input.currentEnvelope.sessionRef,
    currentSessionRevision: input.currentSessionRevision,
    expectedSessionRevision: input.expectedSessionRevision,
    contextStatus: 'sufficient',
    capabilityStatus: 'sufficient',
    budgetStatus: 'sufficient',
    hardSafetyStatus: 'satisfied',
    ownerStatus: 'authorized',
    evidenceRefs: input.evidenceRefs,
  }).snapshot();

  if (reassessment.status === 'blocked') {
    return failureDecision('reassessment_blocked', facts, input, reassessment.policyCode);
  }
  if (
    reassessment.status !== 'recommended' ||
    reassessment.recommendedMode !== input.candidateEnvelope.selectedMode ||
    (reassessment.decisionAction !== 'stay' && reassessment.decisionAction !== 'promote_adjacent')
  ) {
    const policyCode =
      reassessment.status === 'recommended' ? 'transition_not_adjacent' : 'reassessment_unresolved';
    return failureDecision(policyCode, facts, input, reassessment.policyCode);
  }

  const decisionAction = reassessment.decisionAction;
  const reassessmentPolicyCode = reassessment.policyCode;
  if (input.candidateEnvelope.outcome === 'effective') {
    return decision({
      ...facts,
      outcome: 'allow',
      policyCode: 'transition_ready',
      decisionAction,
      reassessmentPolicyCode,
      requiredActionRefs: [],
      evidenceRefs: combinedEvidenceRefs(input),
      fullCompletionClaim: 'not_authorized',
    });
  }
  if (input.candidateEnvelope.outcome === 'degraded') {
    return decision({
      ...facts,
      outcome: 'degraded',
      policyCode: 'transition_ready_degraded',
      decisionAction,
      reassessmentPolicyCode,
      requiredActionRefs: input.candidateEnvelope.requiredActionRefs,
      evidenceRefs: combinedEvidenceRefs(input),
      fullCompletionClaim: 'prohibited',
    });
  }

  const conservative = {
    require_context: ['require_context', 'candidate_context_required'],
    require_approval: ['require_approval', 'candidate_approval_required'],
    blocked: ['blocked', 'candidate_blocked'],
  } as const;
  const [outcome, policyCode] = conservative[input.candidateEnvelope.outcome];
  return decision({
    ...facts,
    outcome,
    policyCode,
    reassessmentPolicyCode,
    requiredActionRefs: input.candidateEnvelope.requiredActionRefs,
    evidenceRefs: combinedEvidenceRefs(input),
    fullCompletionClaim: 'prohibited',
  });
}

function normalizedInputFrom(input: unknown): NormalizedReadinessInput {
  const seen = new WeakSet<object>();
  const material = exactRecord(input, INPUT_KEYS, seen, 'material_invalid');
  const currentEnvelope = envelopeFrom(
    material.currentEnvelope,
    seen,
    'current_envelope_invalid',
    true,
  ) as AcceptedCurrentExecutionEnvelopeSnapshot;
  const executionContext = executionContextFrom(material.executionContext, seen);
  const checkpoint = checkpointFrom(material.checkpoint, seen);
  const candidateEnvelope = envelopeFrom(
    material.candidateEnvelope,
    seen,
    'candidate_envelope_invalid',
    false,
  ) as NormalizedCandidateExecutionEnvelopeSnapshot;
  const currentSessionRevision = revisionFrom(material.currentSessionRevision);
  const expectedSessionRevision = revisionFrom(material.expectedSessionRevision);
  const currentProjectionRevision = revisionFrom(material.currentProjectionRevision);
  const expectedProjectionRevision = revisionFrom(material.expectedProjectionRevision);
  const evidenceRefs = referencesFrom(material.evidenceRefs, 'evidence', seen, 'evidence_invalid');
  if (evidenceRefs.length === 0) {
    throw new ExecutionModeTransitionReadinessPolicyError('evidence_invalid');
  }
  return {
    currentEnvelope,
    executionContext,
    checkpoint,
    candidateEnvelope,
    currentSessionRevision,
    expectedSessionRevision,
    currentProjectionRevision,
    expectedProjectionRevision,
    evidenceRefs,
  };
}

function envelopeFrom(
  value: unknown,
  seen: WeakSet<object>,
  errorReason: 'current_envelope_invalid' | 'candidate_envelope_invalid',
  current: boolean,
): AcceptedCurrentExecutionEnvelopeSnapshot | NormalizedCandidateExecutionEnvelopeSnapshot {
  const material = current
    ? exactRecord(value, ENVELOPE_KEYS, seen, errorReason)
    : candidateEnvelopeRecord(value, seen, 'candidate_envelope_invalid');
  const outcome = closedValue(material.outcome, ENVELOPE_OUTCOMES, errorReason);
  const selectedMode = closedValue(
    material.selectedMode,
    EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
    errorReason,
  );
  const requiredActionRefs = requiredActionReferencesFrom(
    material.requiredActionRefs,
    seen,
    errorReason,
  );
  if (
    (current && (outcome !== 'effective' || requiredActionRefs.length !== 0)) ||
    (!current && outcome === 'effective' && requiredActionRefs.length !== 0) ||
    (!current && outcome !== 'effective' && requiredActionRefs.length === 0) ||
    material.authorityEffect !== 'none' ||
    material.runtimeEffect !== 'none' ||
    material.zeroGrant !== true ||
    material.hardSafety !== 'preserved' ||
    material.finalEdgeEnforcement !== 'required'
  ) {
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
  const envelope = {
    envelopeDecisionRef: referenceFrom(material.envelopeDecisionRef, 'decision', errorReason),
    sessionRef: referenceFrom(material.sessionRef, 'session', errorReason),
    outcome,
    selectedMode,
    requiredActionRefs,
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  } as const;
  if (current) return envelope as AcceptedCurrentExecutionEnvelopeSnapshot;
  return {
    ...envelope,
    ...candidateFreshnessFrom(
      material as Record<(typeof CANDIDATE_ENVELOPE_KEYS)[number], unknown>,
    ),
  } as NormalizedCandidateExecutionEnvelopeSnapshot;
}

function candidateEnvelopeRecord(
  value: unknown,
  seen: WeakSet<object>,
  errorReason: 'candidate_envelope_invalid',
): Record<(typeof CANDIDATE_ENVELOPE_KEYS)[number], unknown> {
  try {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    if (seen.has(value)) throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    seen.add(value);
    const ownKeys = Reflect.ownKeys(value);
    if (
      ownKeys.some(
        key =>
          typeof key !== 'string' || !CANDIDATE_ENVELOPE_KEYS.some(expected => expected === key),
      ) ||
      ENVELOPE_KEYS.some(key => !ownKeys.includes(key))
    ) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const record = Object.create(null) as Record<(typeof CANDIDATE_ENVELOPE_KEYS)[number], unknown>;
    for (const key of CANDIDATE_ENVELOPE_KEYS) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (
        descriptor === undefined &&
        CANDIDATE_FRESHNESS_KEYS.some(candidate => candidate === key)
      ) {
        record[key] = undefined;
        continue;
      }
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
      }
      record[key] = descriptor.value;
    }
    return record;
  } catch (error) {
    if (error instanceof ExecutionModeTransitionReadinessPolicyError) throw error;
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
}

function candidateFreshnessFrom(
  material: Record<(typeof CANDIDATE_ENVELOPE_KEYS)[number], unknown>,
): Pick<
  NormalizedCandidateExecutionEnvelopeSnapshot,
  | 'freshnessAttested'
  | 'resolutionCheckpointRef'
  | 'resolutionSessionRevision'
  | 'resolutionProjectionRevision'
> {
  try {
    const resolutionCheckpointRef = referenceFrom(
      material.resolutionCheckpointRef,
      'lifecycle',
      'candidate_envelope_invalid',
    );
    const resolutionSessionRevision = candidateFreshnessRevisionFrom(
      material.resolutionSessionRevision,
    );
    const resolutionProjectionRevision = candidateFreshnessRevisionFrom(
      material.resolutionProjectionRevision,
    );
    if (resolutionSessionRevision === undefined || resolutionProjectionRevision === undefined) {
      return { freshnessAttested: false };
    }
    return {
      freshnessAttested: true,
      resolutionCheckpointRef,
      resolutionSessionRevision,
      resolutionProjectionRevision,
    };
  } catch {
    return { freshnessAttested: false };
  }
}

function candidateFreshnessRevisionFrom(value: unknown): number | undefined {
  if (!Number.isSafeInteger(value) || Number(value) < 0 || Number(value) > MAX_REVISION) {
    return undefined;
  }
  return Number(value);
}

function executionContextFrom(
  value: unknown,
  seen: WeakSet<object>,
): ActualExecutionContextSnapshot {
  const errorReason = 'execution_context_invalid';
  const material = exactRecord(value, EXECUTION_CONTEXT_KEYS, seen, errorReason);
  return {
    executionContextRef: referenceFrom(material.executionContextRef, 'context', errorReason),
    sessionRef: referenceFrom(material.sessionRef, 'session', errorReason),
    envelopeDecisionRef: referenceFrom(material.envelopeDecisionRef, 'decision', errorReason),
    currentMode: closedValue(
      material.currentMode,
      EXECUTION_MODE_REASSESSMENT_PRIMARY_LADDER,
      errorReason,
    ),
  };
}

function checkpointFrom(
  value: unknown,
  seen: WeakSet<object>,
): ExecutionModeTransitionCheckpointSnapshot {
  const errorReason = 'checkpoint_invalid';
  const material = exactRecord(value, CHECKPOINT_KEYS, seen, errorReason);
  const acceptance = closedValue(
    material.acceptance,
    ['accepted', 'rejected'] as const,
    errorReason,
  );
  const safety = closedValue(material.safety, ['safe', 'unsafe'] as const, errorReason);
  return {
    checkpointRef: referenceFrom(material.checkpointRef, 'lifecycle', errorReason),
    checkpointKind: closedValue(
      material.checkpointKind,
      EXECUTION_MODE_TRANSITION_CHECKPOINT_KINDS,
      errorReason,
    ),
    acceptance,
    safety,
    sessionRef: referenceFrom(material.sessionRef, 'session', errorReason),
    executionContextRef: referenceFrom(material.executionContextRef, 'context', errorReason),
    sessionRevision: revisionFrom(material.sessionRevision),
    projectionRevision: revisionFrom(material.projectionRevision),
    evidenceRefs: referencesFrom(material.evidenceRefs, 'evidence', seen, errorReason),
  };
}

function exactRecord<const T extends readonly string[]>(
  value: unknown,
  keys: T,
  seen: WeakSet<object>,
  errorReason: ExecutionModeTransitionReadinessPolicyErrorReason,
): Record<T[number], unknown> {
  try {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    if (seen.has(value)) throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    seen.add(value);
    const ownKeys = Reflect.ownKeys(value);
    if (
      ownKeys.length !== keys.length ||
      ownKeys.some(key => typeof key !== 'string' || !keys.some(expected => expected === key))
    ) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const record = Object.create(null) as Record<T[number], unknown>;
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
      }
      record[key as T[number]] = descriptor.value;
    }
    return record;
  } catch (error) {
    if (error instanceof ExecutionModeTransitionReadinessPolicyError) throw error;
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
}

function referencesFrom(
  value: unknown,
  namespace: 'decision' | 'evidence',
  seen: WeakSet<object>,
  errorReason: ExecutionModeTransitionReadinessPolicyErrorReason,
): readonly RuntimeOpaqueReference[] {
  try {
    if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    if (seen.has(value)) throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    seen.add(value);
    const lengthDescriptor = Object.getOwnPropertyDescriptor(value, 'length');
    const length = lengthDescriptor?.value;
    if (
      !lengthDescriptor ||
      lengthDescriptor.enumerable ||
      !Number.isSafeInteger(length) ||
      (length as number) < 0 ||
      (length as number) > MAX_REFERENCES
    ) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const expectedKeys = new Set<string>(['length']);
    for (let index = 0; index < (length as number); index += 1) {
      expectedKeys.add(String(index));
    }
    const ownKeys = Reflect.ownKeys(value);
    if (
      ownKeys.length !== expectedKeys.size ||
      ownKeys.some(key => typeof key !== 'string' || !expectedKeys.has(key))
    ) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const references: RuntimeOpaqueReference[] = [];
    for (let index = 0; index < (length as number); index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
      }
      references.push(referenceFrom(descriptor.value, namespace, errorReason));
    }
    return Object.freeze([...new Set(references)].sort());
  } catch (error) {
    if (error instanceof ExecutionModeTransitionReadinessPolicyError) throw error;
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
}

function requiredActionReferencesFrom(
  value: unknown,
  seen: WeakSet<object>,
  errorReason: ExecutionModeTransitionReadinessPolicyErrorReason,
): readonly RuntimeOpaqueReference[] {
  try {
    if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    if (seen.has(value)) throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    seen.add(value);
    const lengthDescriptor = Object.getOwnPropertyDescriptor(value, 'length');
    const length = lengthDescriptor?.value;
    if (
      !lengthDescriptor ||
      lengthDescriptor.enumerable ||
      !Number.isSafeInteger(length) ||
      (length as number) < 0 ||
      (length as number) > MAX_REFERENCES
    ) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const expectedKeys = new Set<string>(['length']);
    for (let index = 0; index < (length as number); index += 1) {
      expectedKeys.add(String(index));
    }
    const ownKeys = Reflect.ownKeys(value);
    if (
      ownKeys.length !== expectedKeys.size ||
      ownKeys.some(key => typeof key !== 'string' || !expectedKeys.has(key))
    ) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    const references: RuntimeOpaqueReference[] = [];
    for (let index = 0; index < (length as number); index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
        throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
      }
      references.push(requiredActionReferenceFrom(descriptor.value, errorReason));
    }
    return Object.freeze([...new Set(references)].sort());
  } catch (error) {
    if (error instanceof ExecutionModeTransitionReadinessPolicyError) throw error;
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
}

function requiredActionReferenceFrom(
  value: unknown,
  errorReason: ExecutionModeTransitionReadinessPolicyErrorReason,
): RuntimeOpaqueReference {
  try {
    if (typeof value === 'string' && value.startsWith('checkpoint:')) {
      const identifier = value.slice('checkpoint:'.length);
      runtimeOpaqueReferenceFrom(`lifecycle:${identifier}`);
      return value as RuntimeOpaqueReference;
    }
    const reference = runtimeOpaqueReferenceFrom(value);
    const namespace = runtimeOpaqueReferenceNamespaceOf(reference);
    if (!REQUIRED_ACTION_REFERENCE_NAMESPACES.some(candidate => candidate === namespace)) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    return reference;
  } catch (error) {
    if (error instanceof ExecutionModeTransitionReadinessPolicyError) throw error;
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
}

function referenceFrom(
  value: unknown,
  namespace: 'session' | 'decision' | 'context' | 'lifecycle' | 'evidence',
  errorReason: ExecutionModeTransitionReadinessPolicyErrorReason,
): RuntimeOpaqueReference {
  try {
    const reference = runtimeOpaqueReferenceFrom(value);
    if (runtimeOpaqueReferenceNamespaceOf(reference) !== namespace) {
      throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
    }
    return reference;
  } catch (error) {
    if (error instanceof ExecutionModeTransitionReadinessPolicyError) throw error;
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
}

function revisionFrom(value: unknown): number {
  if (!Number.isSafeInteger(value) || Number(value) < 0 || Number(value) > MAX_REVISION) {
    throw new ExecutionModeTransitionReadinessPolicyError('revision_invalid');
  }
  return Number(value);
}

function closedValue<const T extends readonly string[]>(
  value: unknown,
  values: T,
  errorReason: ExecutionModeTransitionReadinessPolicyErrorReason,
): T[number] {
  if (typeof value !== 'string' || !values.some(candidate => candidate === value)) {
    throw new ExecutionModeTransitionReadinessPolicyError(errorReason);
  }
  return value as T[number];
}

function decisionFactsFrom(input: NormalizedReadinessInput) {
  return {
    sessionRef: input.currentEnvelope.sessionRef,
    currentEnvelopeDecisionRef: input.currentEnvelope.envelopeDecisionRef,
    candidateEnvelopeDecisionRef: input.candidateEnvelope.envelopeDecisionRef,
    executionContextRef: input.executionContext.executionContextRef,
    checkpointRef: input.checkpoint.checkpointRef,
    currentMode: input.currentEnvelope.selectedMode,
    targetMode: input.candidateEnvelope.selectedMode,
  } as const;
}

function failureDecision(
  policyCode: keyof typeof FAILURE_ACTION_REFS,
  facts: ReturnType<typeof decisionFactsFrom>,
  input: NormalizedReadinessInput,
  reassessmentPolicyCode?: ExecutionModeReassessmentPolicyCode,
): ExecutionModeTransitionReadinessDecisionSnapshot {
  return decision({
    ...facts,
    outcome: 'blocked',
    policyCode,
    ...(reassessmentPolicyCode ? { reassessmentPolicyCode } : {}),
    requiredActionRefs: orderedReferences([
      ...input.candidateEnvelope.requiredActionRefs,
      FAILURE_ACTION_REFS[policyCode],
    ]),
    evidenceRefs: combinedEvidenceRefs(input),
    fullCompletionClaim: 'prohibited',
  });
}

function combinedEvidenceRefs(input: NormalizedReadinessInput): readonly RuntimeOpaqueReference[] {
  return orderedReferences([...input.evidenceRefs, ...input.checkpoint.evidenceRefs]);
}

function orderedReferences(
  references: readonly RuntimeOpaqueReference[],
): readonly RuntimeOpaqueReference[] {
  return Object.freeze([...new Set(references)].sort());
}

function decision(
  facts: Omit<
    ExecutionModeTransitionReadinessDecisionSnapshot,
    'authorityEffect' | 'runtimeEffect' | 'zeroGrant' | 'hardSafety' | 'finalEdgeEnforcement'
  >,
): ExecutionModeTransitionReadinessDecisionSnapshot {
  return Object.freeze({
    ...facts,
    requiredActionRefs: orderedReferences(facts.requiredActionRefs),
    evidenceRefs: orderedReferences(facts.evidenceRefs),
    authorityEffect: 'none',
    runtimeEffect: 'none',
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function decisionRef(identifier: string): RuntimeOpaqueReference {
  return runtimeOpaqueReferenceFrom(`decision:${identifier}`);
}
