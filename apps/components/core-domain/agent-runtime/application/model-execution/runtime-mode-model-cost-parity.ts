import type {
  CanonicalReasoningEffort,
  CostValueClassification,
  ModelExecutionPolicyDecision,
  ModelQualityClass,
  ModelServiceClass,
} from '../../domain/execution-configuration/model-cost-routing-policy.js';
import type {
  HarnessExecutionMode,
  RuntimeModelTier,
  RuntimeReasoningEffort,
} from '../../domain/execution-mode/index.js';

export type ModelCostParityMismatchAxis =
  | 'assignment_ref'
  | 'budget'
  | 'decision_ref'
  | 'endpoint'
  | 'persisted_evidence'
  | 'quality_class'
  | 'reasoning_effort'
  | 'service_class'
  | 'shadow_decision';

export interface RuntimeModeLegacyCompatibilityEvidence {
  readonly mode: HarnessExecutionMode;
  readonly modelTier: RuntimeModelTier;
  readonly reasoningEffort: RuntimeReasoningEffort;
}

export type PersistedModelCostAssignmentEvidence =
  | {
      readonly status: 'available';
      readonly assignmentRef: string;
      readonly decisionRef: string;
      readonly classification: CostValueClassification;
      /** Null is preserved when failed attempts leave the cost unknown. */
      readonly totalPaidCostMicrousd: number | null;
    }
  | {
      readonly status: 'unavailable';
      readonly reason: 'missing_projection' | 'unknown_cost' | 'persistence_unavailable';
    };

export interface ModelCostAssignmentNarrowingEvidence {
  readonly qualityClasses?: readonly ModelQualityClass[];
  readonly reasoningEfforts?: readonly CanonicalReasoningEffort[];
  readonly serviceClasses?: readonly ModelServiceClass[];
  readonly endpoints?: readonly string[];
}

export interface RuntimeModeModelCostParityRequest {
  readonly assignmentRef: string;
  readonly legacyMode: RuntimeModeLegacyCompatibilityEvidence;
  readonly persistedEvidence: PersistedModelCostAssignmentEvidence;
  readonly userNarrowing?: ModelCostAssignmentNarrowingEvidence;
  readonly budgetStatus: 'within_budget' | 'exceeded' | 'unknown';
}

export type ProviderNeutralShadowDecisionEvidence =
  | {
      readonly status: 'decision_created';
      readonly decision: Pick<
        ModelExecutionPolicyDecision,
        | 'decisionRef'
        | 'qualityClass'
        | 'canonicalReasoningEffort'
        | 'serviceClass'
        | 'endpoint'
        | 'authorityEffect'
      >;
    }
  | {
      readonly status: 'unavailable';
      readonly reason: 'no_compatible_candidate' | 'quality_class_unavailable';
    };

export interface RuntimeModeModelCostParityObservation {
  readonly assignmentRef: string;
  readonly mode: HarnessExecutionMode;
  readonly status: 'matched' | 'mismatch' | 'unavailable';
  readonly mismatchAxes: readonly ModelCostParityMismatchAxis[];
  readonly reasonCodes: readonly string[];
  /** Legacy values remain evidence only; they cannot select execution material. */
  readonly legacyModeSelectionEffect: 'none';
  readonly currentExecutableSelectionEffect: 'none';
  readonly authorityEffect: 'none';
}

/**
 * Correlates report-only mode compatibility, shadow selection, and preloaded
 * persisted evidence. It intentionally never receives a provider/model value
 * and therefore cannot influence the current executable resolver.
 */
export function correlateRuntimeModeModelCostAssignment(input: {
  readonly request: RuntimeModeModelCostParityRequest;
  readonly shadow: ProviderNeutralShadowDecisionEvidence;
}): RuntimeModeModelCostParityObservation {
  const mismatchAxes = new Set<ModelCostParityMismatchAxis>();
  if (input.shadow.status === 'unavailable') {
    mismatchAxes.add('shadow_decision');
    if (input.shadow.reason === 'quality_class_unavailable') mismatchAxes.add('quality_class');
  }
  if (input.request.persistedEvidence.status === 'unavailable') {
    mismatchAxes.add('persisted_evidence');
  }
  if (
    input.shadow.status === 'decision_created' &&
    input.request.persistedEvidence.status === 'available'
  ) {
    const decision = input.shadow.decision;
    const persisted = input.request.persistedEvidence;
    if (persisted.assignmentRef !== input.request.assignmentRef) mismatchAxes.add('assignment_ref');
    if (persisted.decisionRef !== decision.decisionRef) mismatchAxes.add('decision_ref');
    if (!narrowingIncludes(input.request.userNarrowing?.qualityClasses, decision.qualityClass)) {
      mismatchAxes.add('quality_class');
    }
    if (
      !narrowingIncludes(
        input.request.userNarrowing?.reasoningEfforts,
        decision.canonicalReasoningEffort,
      )
    ) {
      mismatchAxes.add('reasoning_effort');
    }
    if (!narrowingIncludes(input.request.userNarrowing?.serviceClasses, decision.serviceClass)) {
      mismatchAxes.add('service_class');
    }
    if (!narrowingIncludes(input.request.userNarrowing?.endpoints, decision.endpoint)) {
      mismatchAxes.add('endpoint');
    }
  }
  if (input.request.budgetStatus !== 'within_budget') mismatchAxes.add('budget');

  const axes = [...mismatchAxes].sort();
  const status =
    input.shadow.status === 'unavailable' ||
    input.request.persistedEvidence.status === 'unavailable' ||
    input.request.budgetStatus === 'unknown'
      ? 'unavailable'
      : axes.length > 0
        ? 'mismatch'
        : 'matched';
  return immutable({
    assignmentRef: input.request.assignmentRef,
    mode: input.request.legacyMode.mode,
    status,
    mismatchAxes: axes,
    reasonCodes: [
      'LEGACY_MODE_COMPATIBILITY_NON_AUTHORIZING',
      ...axes.map(axis => `MISMATCH_${axis.toUpperCase()}`),
    ],
    legacyModeSelectionEffect: 'none',
    currentExecutableSelectionEffect: 'none',
    authorityEffect: 'none',
  });
}

function narrowingIncludes<T>(allowed: readonly T[] | undefined, selected: T): boolean {
  return allowed === undefined || allowed.includes(selected);
}

function immutable<T>(value: T): T {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const nested of Object.values(value)) immutable(nested);
  return Object.freeze(value);
}
