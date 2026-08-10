import type {
  ModelCostUsageFacts,
  ModelExecutionPolicyDecision,
  ModelProviderCandidateInput,
  ModelServiceClass,
  ProviderCandidateCompatibility,
} from '../../../domain/execution-configuration/model-cost-routing-policy.js';
import type { RuntimeClock } from '../../runtime-clock.js';

/**
 * One immutable provider catalog and pricing revision. Adapters with different
 * rates per service class expose one candidate per independently priced option.
 */
export interface ModelProviderCatalogPricingSnapshot {
  readonly schemaVersion: number;
  readonly catalogVersion: number;
  readonly catalogRef: string;
  readonly observedAt: string;
  readonly sourceRefs: readonly string[];
  readonly candidates: readonly ModelProviderCandidateInput[];
  readonly authorityEffect: 'none';
}

export interface ModelProviderCatalogPricingSnapshotPort {
  readSnapshot(): ModelProviderCatalogPricingSnapshot;
}

export type ModelCostRoutingClock = Pick<RuntimeClock, 'now'>;

/** Raw provider response material stays behind this outbound adapter port. */
export interface ModelExecutionUsageNormalizationInput {
  readonly providerId: string;
  readonly requestedModelId: string;
  /** The response contract that produced providerResponse; no inference is permitted. */
  readonly endpoint: 'responses' | 'chat_completions';
  readonly providerResponse: unknown;
  readonly latencyMs: number;
}

export interface NormalizedModelExecutionUsage {
  readonly requestedModelId: string;
  readonly returnedModelId?: string;
  readonly serviceClass?: ModelServiceClass;
  readonly reasoningTokens?: number;
  readonly usage: ModelCostUsageFacts;
  readonly latencyMs: number;
  readonly unknownFields: readonly string[];
}

export interface ModelExecutionUsageNormalizer {
  normalize(input: ModelExecutionUsageNormalizationInput): NormalizedModelExecutionUsage;
}

export type ShadowModelCostDecisionObservation =
  | {
      readonly kind: 'model_cost_selection_shadow';
      readonly observationRef: string;
      readonly observedAt: string;
      readonly status: 'decision_created';
      readonly providerCatalogRef: string;
      readonly compatibility: readonly ProviderCandidateCompatibility[];
      readonly decision: ModelExecutionPolicyDecision;
      readonly reasonCodes: readonly string[];
      readonly reportOnly: true;
      readonly currentExecutableSelectionEffect: 'none';
      readonly authorityEffect: 'none';
    }
  | {
      readonly kind: 'model_cost_selection_shadow';
      readonly observationRef: string;
      readonly observedAt: string;
      readonly status: 'no_compatible_candidate';
      readonly providerCatalogRef: string;
      readonly compatibility: readonly ProviderCandidateCompatibility[];
      readonly decision?: undefined;
      readonly reasonCodes: readonly string[];
      readonly reportOnly: true;
      readonly currentExecutableSelectionEffect: 'none';
      readonly authorityEffect: 'none';
    };

export interface ShadowModelCostDecisionObserver {
  observe(observation: ShadowModelCostDecisionObservation): void;
}
