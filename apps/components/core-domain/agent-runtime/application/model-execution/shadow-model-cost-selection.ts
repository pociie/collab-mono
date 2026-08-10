import {
  createModelCostEnvelope,
  createModelExecutionPolicyDecision,
  createModelProviderCandidate,
  createModelRoleBounds,
  createModelWorkloadFacts,
  filterCompatibleProviderCandidates,
  rankCompatibleProviderCandidates,
  type CandidateEvaluation,
  type ModelCandidateNarrowing,
  type ModelCostEnvelopeInput,
  type ModelExecutionPolicyDecision,
  type ModelRoleBoundsInput,
  type ModelWorkloadFactsInput,
  type ProviderCandidateCompatibility,
} from '../../domain/execution-configuration/model-cost-routing-policy.js';
import type {
  ModelCostRoutingClock,
  ModelProviderCatalogPricingSnapshotPort,
  ShadowModelCostDecisionObservation,
  ShadowModelCostDecisionObserver,
} from '../ports/outbound/model-cost-routing-ports.js';
import {
  correlateRuntimeModeModelCostAssignment,
  type RuntimeModeModelCostParityObservation,
  type RuntimeModeModelCostParityRequest,
} from './runtime-mode-model-cost-parity.js';

export interface ShadowModelCostSelectionInput {
  readonly decisionRef: string;
  readonly observationRef: string;
  readonly escalationPolicyRef: string;
  readonly workload: ModelWorkloadFactsInput;
  readonly roleBounds: ModelRoleBoundsInput;
  readonly envelope: ModelCostEnvelopeInput;
  /** Explicit user input is applied only as a narrowing constraint. */
  readonly userNarrowing?: ModelCandidateNarrowing;
  readonly evaluations?: readonly CandidateEvaluation[];
  readonly surfaceReasoningPreset?: string;
  readonly surfaceCapabilitySnapshotRef?: string;
  /** Preloaded private evidence, correlated before executable resolution. */
  readonly modeCostParity?: RuntimeModeModelCostParityRequest;
}

export type ShadowModelCostObservationDelivery =
  | { readonly status: 'recorded' }
  | { readonly status: 'failed'; readonly message: string };

export type ShadowModelCostSelectionResult =
  | {
      readonly status: 'decision_created';
      readonly decision: ModelExecutionPolicyDecision;
      readonly compatibility: readonly ProviderCandidateCompatibility[];
      readonly observation: ShadowModelCostDecisionObservation;
      readonly modeCostParity?: RuntimeModeModelCostParityObservation;
      readonly observationDelivery: ShadowModelCostObservationDelivery;
      readonly currentExecutableSelectionEffect: 'none';
      readonly authorityEffect: 'none';
    }
  | {
      readonly status: 'no_compatible_candidate';
      readonly decision?: undefined;
      readonly compatibility: readonly ProviderCandidateCompatibility[];
      readonly observation: ShadowModelCostDecisionObservation;
      readonly modeCostParity?: RuntimeModeModelCostParityObservation;
      readonly observationDelivery: ShadowModelCostObservationDelivery;
      readonly currentExecutableSelectionEffect: 'none';
      readonly authorityEffect: 'none';
    };

export interface ShadowModelCostSelectionDependencies {
  readonly catalog: ModelProviderCatalogPricingSnapshotPort;
  readonly clock: ModelCostRoutingClock;
  readonly observer: ShadowModelCostDecisionObserver;
}

/**
 * Produces report-only policy evidence. It never receives, authorizes, or
 * substitutes the existing executable model selection.
 */
export class ShadowModelCostSelectionUseCase {
  constructor(private readonly dependencies: ShadowModelCostSelectionDependencies) {}

  conduct(input: ShadowModelCostSelectionInput): ShadowModelCostSelectionResult {
    const snapshot = this.dependencies.catalog.readSnapshot();
    const workload = createModelWorkloadFacts(input.workload);
    const roleBounds = createModelRoleBounds(input.roleBounds);
    const envelope = createModelCostEnvelope(input.envelope);
    const candidates = snapshot.candidates.map(candidate =>
      createModelProviderCandidate(candidate),
    );
    const compatibility = filterCompatibleProviderCandidates({
      workload,
      roleBounds,
      envelope,
      candidates,
      narrowing: input.userNarrowing,
    });
    const ranking = rankCompatibleProviderCandidates({
      compatibility,
      workload,
      evaluations: input.evaluations,
    });
    const selected = ranking.ranked[0];
    const observedAt = this.dependencies.clock.now().toISOString();

    if (!selected) {
      const reasonCodes = uniqueSorted([
        'NO_COMPATIBLE_CANDIDATE',
        'REPORT_ONLY',
        ...compatibility.flatMap(entry => entry.rejectionCodes),
      ]);
      const observation = deepFreeze<ShadowModelCostDecisionObservation>({
        kind: 'model_cost_selection_shadow',
        observationRef: input.observationRef,
        observedAt,
        status: 'no_compatible_candidate',
        providerCatalogRef: snapshot.catalogRef,
        compatibility,
        reasonCodes,
        reportOnly: true,
        currentExecutableSelectionEffect: 'none',
        authorityEffect: 'none',
      });
      const modeCostParity = input.modeCostParity
        ? correlateRuntimeModeModelCostAssignment({
            request: input.modeCostParity,
            shadow: { status: 'unavailable', reason: 'no_compatible_candidate' },
          })
        : undefined;
      return deepFreeze({
        status: 'no_compatible_candidate',
        compatibility,
        observation,
        observationDelivery: this.deliver(observation),
        ...(modeCostParity ? { modeCostParity } : {}),
        currentExecutableSelectionEffect: 'none',
        authorityEffect: 'none',
      });
    }

    const rejectedCandidateRefs = compatibility
      .filter(entry => entry.candidate.candidateRef !== selected.candidate.candidateRef)
      .map(entry => entry.candidate.candidateRef)
      .sort();
    const reasonCodes = uniqueSorted([
      'REPORT_ONLY',
      ranking.reportOnly ? 'CONSERVATIVE_SUCCESS_PROBABILITY' : 'EVALUATION_BACKED_SELECTION',
      ...(input.userNarrowing ? ['USER_NARROWING_APPLIED'] : []),
    ]);
    const decision = createModelExecutionPolicyDecision({
      decisionRef: input.decisionRef,
      workloadRef: workload.workloadRef,
      costEnvelopeRef: envelope.envelopeRef,
      providerCatalogRef: snapshot.catalogRef,
      selected,
      surfaceReasoningPreset: input.surfaceReasoningPreset,
      surfaceCapabilitySnapshotRef: input.surfaceCapabilitySnapshotRef,
      rejectedCandidateRefs,
      reasonCodes,
      escalationPolicyRef: input.escalationPolicyRef,
    });
    const observation = deepFreeze<ShadowModelCostDecisionObservation>({
      kind: 'model_cost_selection_shadow',
      observationRef: input.observationRef,
      observedAt,
      status: 'decision_created',
      providerCatalogRef: snapshot.catalogRef,
      compatibility,
      decision,
      reasonCodes,
      reportOnly: true,
      currentExecutableSelectionEffect: 'none',
      authorityEffect: 'none',
    });
    const modeCostParity = input.modeCostParity
      ? correlateRuntimeModeModelCostAssignment({
          request: input.modeCostParity,
          shadow: {
            status: 'decision_created',
            decision,
          },
        })
      : undefined;

    return deepFreeze({
      status: 'decision_created',
      decision,
      compatibility,
      observation,
      observationDelivery: this.deliver(observation),
      ...(modeCostParity ? { modeCostParity } : {}),
      currentExecutableSelectionEffect: 'none',
      authorityEffect: 'none',
    });
  }

  private deliver(
    observation: ShadowModelCostDecisionObservation,
  ): ShadowModelCostObservationDelivery {
    try {
      this.dependencies.observer.observe(observation);
      return deepFreeze({ status: 'recorded' });
    } catch (error) {
      return deepFreeze({
        status: 'failed',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

const uniqueSorted = (values: readonly string[]): readonly string[] => [...new Set(values)].sort();

const deepFreeze = <T>(value: T): T => {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;
  for (const nested of Object.values(value)) deepFreeze(nested);
  return Object.freeze(value);
};
