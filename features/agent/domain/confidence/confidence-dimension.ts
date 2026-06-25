export type ConfidenceDimensionId =
  | 'ambiguity'
  | 'domainComplexity'
  | 'risk'
  | 'contextSufficiency'
  | 'executionReadiness'
  | 'verifiability';

export interface ConfidenceDimensionScore {
  readonly id: ConfidenceDimensionId;
  readonly score: number;
  readonly weight: number;
  readonly reasons: readonly string[];
}

export const CONFIDENCE_DIMENSION_WEIGHTS: Readonly<Record<ConfidenceDimensionId, number>> = {
  ambiguity:          0.20,
  domainComplexity:   0.15,
  risk:               0.20,
  contextSufficiency: 0.25,
  executionReadiness: 0.10,
  verifiability:      0.10,
};

