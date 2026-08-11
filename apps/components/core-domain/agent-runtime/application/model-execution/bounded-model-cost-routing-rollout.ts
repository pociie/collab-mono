/**
 * Private Phase 6 admission policy.  It deliberately returns a routing choice
 * rather than mutating the legacy resolver: callers can therefore atomically
 * turn new work off while a decision already admitted remains pinned.
 */
export const MODEL_COST_ROUTING_ROLLOUT_ENV = 'COLLAB_MODEL_COST_ROUTING_ROLLOUT_V1';

export const MODEL_COST_ROUTING_ROLLOUT_VALUES = [
  'off',
  'communication',
  'investigation',
  'single_task',
  'loop',
  'orchestration',
  'session_control',
] as const;

export type ModelCostRoutingRolloutValue = (typeof MODEL_COST_ROUTING_ROLLOUT_VALUES)[number];
export type ModelCostRoutingCohort = Exclude<ModelCostRoutingRolloutValue, 'off'>;

export const PHASE_6_CANARY_CAPS = Object.freeze({
  maxEstimatedCallCostMicrousd: 20_000,
  maxActualAssignmentCostMicrousd: 40_000,
  maxActualPhaseCostMicrousd: 5_000_000,
  warningRatio: 0.75,
  minSamples: 100,
  minElapsedHours: 120,
  maxFailureRateRegressionPercentagePoints: 2,
  humanOwner: 'judangs',
  activationRef: 'decision:phase6:activation-approved',
} as const);

export interface Phase6CanaryAdmissionInput {
  readonly rolloutValue: string | undefined;
  readonly cohort: ModelCostRoutingCohort;
  readonly risk: 'low' | 'medium' | 'high' | 'critical';
  readonly activationRef?: string;
  readonly estimatedCallCostMicrousd: number | undefined;
  readonly actualAssignmentCostMicrousd: number | null;
  readonly actualPhaseCostMicrousd: number | null;
  readonly priorAttemptFingerprints: readonly string[];
  readonly nextAttemptFingerprint?: string;
  readonly automaticEscalations: number;
  /**
   * Private strict-v4 correlation carried only when composition persistence is
   * enabled. Admission remains legacy-compatible when the coordinator is absent.
   */
  readonly persistence?: Phase6CanaryPersistenceContext;
}

export interface Phase6CanaryPersistenceContext {
  readonly sessionId: string;
  readonly sliceRef: string;
  readonly runId: string;
  readonly assignmentId: string;
  readonly phaseRef: string;
  readonly correlationId: string;
  readonly attemptRef: string;
  readonly attemptNumber: number;
  readonly contractRevision: string;
  readonly catalogRevision: string;
  readonly pricingRevision: string;
  readonly projectionRevision: number;
}

export type Phase6CanaryAdmission =
  | {
      readonly status: 'route_policy';
      readonly cohort: 'communication';
      readonly pinned: true;
      readonly reason: 'ACTIVATED_COMMUNICATION';
    }
  | {
      readonly status: 'legacy';
      readonly pinned: false;
      readonly reason:
        | 'FLAG_UNSET_OR_MALFORMED'
        | 'ROLLOUT_OFF'
        | 'COHORT_NOT_APPROVED'
        | 'HIGH_RISK'
        | 'ACTIVATION_NOT_APPROVED'
        | 'UNKNOWN_ESTIMATE'
        | 'CALL_CAP_EXCEEDED'
        | 'ASSIGNMENT_CAP_EXCEEDED'
        | 'PHASE_CAP_EXCEEDED'
        | 'DUPLICATE_FINGERPRINT'
        | 'SECOND_UNRESOLVED_ATTEMPT';
      readonly privateObservation: true;
    };

/** Parse once at the composition boundary; unknown future values fail closed. */
export function parseModelCostRoutingRollout(
  value: string | undefined,
): ModelCostRoutingRolloutValue | undefined {
  return MODEL_COST_ROUTING_ROLLOUT_VALUES.includes(value as ModelCostRoutingRolloutValue)
    ? (value as ModelCostRoutingRolloutValue)
    : undefined;
}

export function admitPhase6Canary(input: Phase6CanaryAdmissionInput): Phase6CanaryAdmission {
  const rollout = parseModelCostRoutingRollout(input.rolloutValue);
  if (!rollout) return legacy('FLAG_UNSET_OR_MALFORMED');
  if (rollout === 'off') return legacy('ROLLOUT_OFF');
  // Human approval deliberately enables only the first, low-risk cohort.
  if (input.cohort !== 'communication' || rollout !== 'communication')
    return legacy('COHORT_NOT_APPROVED');
  if (input.risk !== 'low') return legacy('HIGH_RISK');
  if (input.activationRef !== PHASE_6_CANARY_CAPS.activationRef)
    return legacy('ACTIVATION_NOT_APPROVED');
  if (!isKnownNonNegative(input.estimatedCallCostMicrousd)) return legacy('UNKNOWN_ESTIMATE');
  if (input.estimatedCallCostMicrousd > PHASE_6_CANARY_CAPS.maxEstimatedCallCostMicrousd)
    return legacy('CALL_CAP_EXCEEDED');
  if (
    !isKnownNonNegative(input.actualAssignmentCostMicrousd) ||
    input.actualAssignmentCostMicrousd + input.estimatedCallCostMicrousd >
      PHASE_6_CANARY_CAPS.maxActualAssignmentCostMicrousd
  )
    return legacy('ASSIGNMENT_CAP_EXCEEDED');
  if (
    !isKnownNonNegative(input.actualPhaseCostMicrousd) ||
    input.actualPhaseCostMicrousd + input.estimatedCallCostMicrousd >
      PHASE_6_CANARY_CAPS.maxActualPhaseCostMicrousd
  )
    return legacy('PHASE_CAP_EXCEEDED');
  if (
    input.nextAttemptFingerprint &&
    input.priorAttemptFingerprints.includes(input.nextAttemptFingerprint)
  )
    return legacy('DUPLICATE_FINGERPRINT');
  if (input.automaticEscalations > 1) return legacy('SECOND_UNRESOLVED_ATTEMPT');
  return Object.freeze({
    status: 'route_policy',
    cohort: 'communication',
    pinned: true,
    reason: 'ACTIVATED_COMMUNICATION',
  });
}

export type Phase6AttemptResolution =
  | { readonly action: 'complete'; readonly reason: 'IDENTITY_RECONCILED' }
  | {
      readonly action: 'stop_cohort';
      readonly reason: 'RETURNED_IDENTITY_UNAVAILABLE' | 'RETURNED_IDENTITY_MISMATCH';
    }
  | { readonly action: 'escalate_once'; readonly reason: 'ATTRIBUTABLE_QUALITY_GAP' }
  | {
      readonly action: 'ask_human';
      readonly owner: 'judangs';
      readonly reason: 'SECOND_UNRESOLVED_ATTEMPT' | 'HARD_CAP' | 'UNATTRIBUTABLE_FAILURE';
    };

export function resolvePhase6Attempt(input: {
  readonly requestedModelId: string;
  readonly returnedModelId?: string;
  readonly pinnedCatalogModelIds: readonly string[];
  readonly qualityGapAttributable: boolean;
  readonly automaticEscalations: number;
  readonly hardCapReached: boolean;
}): Phase6AttemptResolution {
  if (input.hardCapReached)
    return Object.freeze({ action: 'ask_human', owner: 'judangs', reason: 'HARD_CAP' });
  if (!input.returnedModelId)
    return Object.freeze({ action: 'stop_cohort', reason: 'RETURNED_IDENTITY_UNAVAILABLE' });
  if (
    input.requestedModelId !== input.returnedModelId ||
    !input.pinnedCatalogModelIds.includes(input.requestedModelId)
  )
    return Object.freeze({ action: 'stop_cohort', reason: 'RETURNED_IDENTITY_MISMATCH' });
  if (input.automaticEscalations === 0 && input.qualityGapAttributable)
    return Object.freeze({ action: 'escalate_once', reason: 'ATTRIBUTABLE_QUALITY_GAP' });
  if (input.automaticEscalations >= 1)
    return Object.freeze({
      action: 'ask_human',
      owner: 'judangs',
      reason: 'SECOND_UNRESOLVED_ATTEMPT',
    });
  return Object.freeze({ action: 'complete', reason: 'IDENTITY_RECONCILED' });
}

export function canContinuePhase6Canary(input: {
  readonly samples: number;
  readonly elapsedHours: number;
  readonly failureRateRegressionPercentagePoints: number;
}): boolean {
  return (
    input.samples >= PHASE_6_CANARY_CAPS.minSamples &&
    input.elapsedHours >= PHASE_6_CANARY_CAPS.minElapsedHours &&
    input.failureRateRegressionPercentagePoints <=
      PHASE_6_CANARY_CAPS.maxFailureRateRegressionPercentagePoints
  );
}

function isKnownNonNegative(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function legacy(
  reason: Extract<Phase6CanaryAdmission, { status: 'legacy' }>['reason'],
): Phase6CanaryAdmission {
  return Object.freeze({ status: 'legacy', pinned: false, reason, privateObservation: true });
}
