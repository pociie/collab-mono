const SAFE_REF = /^[A-Za-z0-9][A-Za-z0-9._:@+-]{0,255}$/;
const SHA256_DIGEST = /^sha256:[0-9a-f]{64}$/;

export type ModelStepEffectStatus = 'settled' | 'unsettled' | 'unknown';

export type ModelStepTerminalStatus =
  | 'accepted'
  | 'aborted'
  | 'effect_not_settled'
  | 'validation_stopped'
  | 'iteration_budget_exhausted'
  | 'candidate_digest_required'
  | 'repeated_fingerprint'
  | 'no_progress';

export type ModelStepContinuationStatus = 'continue';

export type ModelStepDecisionStatus = ModelStepTerminalStatus | ModelStepContinuationStatus;

export interface BoundedModelLoopPlan {
  readonly loopRef: string;
  readonly maxIterations: number;
  readonly stopConditionRefs: readonly string[];
}

export interface BoundedModelLoopState {
  readonly loopRef: string;
  readonly maxIterations: number;
  readonly stopConditionRefs: readonly string[];
  readonly completedStepCount: number;
  readonly candidateDigests: readonly string[];
  readonly retryFingerprints: readonly string[];
}

export interface ModelStepObservation {
  readonly candidateRef: string;
  readonly candidateDigest?: string;
  readonly effectStatus: ModelStepEffectStatus;
}

export type ModelStepValidationDecision<TNextInput> =
  | {
      readonly kind: 'accept';
      readonly validationRef: string;
    }
  | {
      readonly kind: 'revise';
      readonly validationRef: string;
      readonly retryFingerprint: string;
      readonly nextInput: TNextInput;
    }
  | {
      readonly kind: 'stop';
      readonly validationRef: string;
    };

export interface ModelStepReceipt {
  readonly schema: 'bounded-model-step-receipt/v1';
  readonly loopRef: string;
  readonly stepRef: string;
  readonly stepCount: number;
  readonly candidateRef: string;
  readonly candidateDigest?: string;
  readonly effectStatus: ModelStepEffectStatus;
  readonly validationRef: string;
  readonly retryFingerprint?: string;
  readonly decisionStatus: ModelStepDecisionStatus;
  readonly receiptStatus: 'settled' | 'unsettled';
}

export interface BoundedModelLoopTransition {
  readonly state: BoundedModelLoopState;
  readonly receipt: ModelStepReceipt;
  readonly decisionStatus: ModelStepDecisionStatus;
}

export type BoundedModelLoopInvariantReason =
  | 'loop_ref_invalid'
  | 'iteration_bound_invalid'
  | 'stop_condition_missing'
  | 'stop_condition_ref_invalid'
  | 'candidate_ref_invalid'
  | 'candidate_digest_invalid'
  | 'validation_ref_invalid'
  | 'retry_fingerprint_invalid'
  | 'state_step_count_invalid';

export class BoundedModelLoopInvariantError extends Error {
  readonly name = 'BoundedModelLoopInvariantError';

  constructor(readonly reason: BoundedModelLoopInvariantReason) {
    super(`bounded model loop invariant failed: ${reason}`);
  }
}

export function openBoundedModelLoop(plan: BoundedModelLoopPlan): BoundedModelLoopState {
  const loopRef = safeRef(plan.loopRef, 'loop_ref_invalid');
  if (!Number.isInteger(plan.maxIterations) || plan.maxIterations < 1 || plan.maxIterations > 3) {
    throw new BoundedModelLoopInvariantError('iteration_bound_invalid');
  }
  if (plan.stopConditionRefs.length === 0) {
    throw new BoundedModelLoopInvariantError('stop_condition_missing');
  }
  const stopConditionRefs = plan.stopConditionRefs.map(ref =>
    safeRef(ref, 'stop_condition_ref_invalid'),
  );

  return frozenState({
    loopRef,
    maxIterations: plan.maxIterations,
    stopConditionRefs,
    completedStepCount: 0,
    candidateDigests: [],
    retryFingerprints: [],
  });
}

export function settleBoundedModelStep<TNextInput>(input: {
  readonly state: BoundedModelLoopState;
  readonly observation: ModelStepObservation;
  readonly validation: ModelStepValidationDecision<TNextInput>;
  readonly aborted: boolean;
}): BoundedModelLoopTransition {
  const { state } = input;
  assertState(state);
  const candidateRef = safeRef(input.observation.candidateRef, 'candidate_ref_invalid');
  const candidateDigest =
    input.observation.candidateDigest === undefined
      ? undefined
      : sha256Digest(input.observation.candidateDigest, 'candidate_digest_invalid');
  const validationRef = safeRef(input.validation.validationRef, 'validation_ref_invalid');
  const retryFingerprint =
    input.validation.kind === 'revise'
      ? sha256Digest(input.validation.retryFingerprint, 'retry_fingerprint_invalid')
      : undefined;
  const stepCount = state.completedStepCount + 1;
  const nextState = frozenState({
    ...state,
    completedStepCount: stepCount,
    candidateDigests:
      candidateDigest === undefined
        ? state.candidateDigests
        : [...state.candidateDigests, candidateDigest],
    retryFingerprints:
      retryFingerprint === undefined
        ? state.retryFingerprints
        : [...state.retryFingerprints, retryFingerprint],
  });

  const decisionStatus = decisionStatusFrom({
    state,
    observation: input.observation,
    validation: input.validation,
    candidateDigest,
    retryFingerprint,
    aborted: input.aborted,
    stepCount,
  });

  return Object.freeze({
    state: nextState,
    decisionStatus,
    receipt: Object.freeze({
      schema: 'bounded-model-step-receipt/v1',
      loopRef: state.loopRef,
      stepRef: `${state.loopRef}:step:${stepCount}`,
      stepCount,
      candidateRef,
      ...(candidateDigest === undefined ? {} : { candidateDigest }),
      effectStatus: input.observation.effectStatus,
      validationRef,
      ...(retryFingerprint === undefined ? {} : { retryFingerprint }),
      decisionStatus,
      receiptStatus: input.observation.effectStatus === 'settled' ? 'settled' : 'unsettled',
    }),
  });
}

function decisionStatusFrom<TNextInput>(input: {
  readonly state: BoundedModelLoopState;
  readonly observation: ModelStepObservation;
  readonly validation: ModelStepValidationDecision<TNextInput>;
  readonly candidateDigest?: string;
  readonly retryFingerprint?: string;
  readonly aborted: boolean;
  readonly stepCount: number;
}): ModelStepDecisionStatus {
  if (input.aborted) return 'aborted';
  if (input.observation.effectStatus !== 'settled') return 'effect_not_settled';
  if (
    input.candidateDigest !== undefined &&
    input.state.candidateDigests.includes(input.candidateDigest)
  ) {
    return 'no_progress';
  }
  if (input.validation.kind === 'accept') return 'accepted';
  if (input.validation.kind === 'stop') return 'validation_stopped';
  if (input.candidateDigest === undefined) return 'candidate_digest_required';
  if (
    input.retryFingerprint !== undefined &&
    input.state.retryFingerprints.includes(input.retryFingerprint)
  ) {
    return 'repeated_fingerprint';
  }
  if (input.stepCount >= input.state.maxIterations) return 'iteration_budget_exhausted';
  return 'continue';
}

function assertState(state: BoundedModelLoopState): void {
  safeRef(state.loopRef, 'loop_ref_invalid');
  if (
    !Number.isInteger(state.completedStepCount) ||
    state.completedStepCount < 0 ||
    state.completedStepCount >= state.maxIterations
  ) {
    throw new BoundedModelLoopInvariantError('state_step_count_invalid');
  }
}

function safeRef(value: string, reason: BoundedModelLoopInvariantReason): string {
  if (!SAFE_REF.test(value)) throw new BoundedModelLoopInvariantError(reason);
  return value;
}

function sha256Digest(value: string, reason: BoundedModelLoopInvariantReason): string {
  if (!SHA256_DIGEST.test(value)) throw new BoundedModelLoopInvariantError(reason);
  return value;
}

function frozenState(state: BoundedModelLoopState): BoundedModelLoopState {
  return Object.freeze({
    ...state,
    stopConditionRefs: Object.freeze([...state.stopConditionRefs]),
    candidateDigests: Object.freeze([...state.candidateDigests]),
    retryFingerprints: Object.freeze([...state.retryFingerprints]),
  });
}
