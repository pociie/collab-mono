import type { DesignConceptCountPlan, DesignConceptCountReason } from './designIdeationModel';

export type DesignRequestComplexity = 'low' | 'medium' | 'high';
export type DesignExplorationBreadth = 'focused' | 'balanced' | 'broad';

export interface DesignConceptCountPolicyInput {
  requestedCount?: number;
  complexity?: DesignRequestComplexity;
  explorationBreadth?: DesignExplorationBreadth;
}

const MINIMUM_CONCEPT_COUNT = 4;
const MAXIMUM_CONCEPT_COUNT = 12;
const DEFAULT_CONCEPT_COUNT = 6;

function boundedCount(value: number): number {
  return Math.min(MAXIMUM_CONCEPT_COUNT, Math.max(MINIMUM_CONCEPT_COUNT, value));
}

function baseCount(complexity: DesignRequestComplexity): number {
  if (complexity === 'low') return MINIMUM_CONCEPT_COUNT;
  if (complexity === 'high') return 8;
  return DEFAULT_CONCEPT_COUNT;
}

function countReason(
  complexity: DesignRequestComplexity,
  explorationBreadth: DesignExplorationBreadth,
): DesignConceptCountReason {
  if (explorationBreadth === 'broad') return 'broad-exploration';
  if (complexity === 'low') return 'low-complexity';
  if (complexity === 'high') return 'high-complexity';
  return 'default-balanced';
}

export function planDesignConceptCount(
  input: DesignConceptCountPolicyInput = {},
): DesignConceptCountPlan {
  const explicitCount = input.requestedCount;
  if (explicitCount !== undefined && Number.isFinite(explicitCount)) {
    const targetCount = boundedCount(Math.round(explicitCount));
    return {
      targetCount,
      batchSize: targetCount,
      minimum: MINIMUM_CONCEPT_COUNT,
      maximum: MAXIMUM_CONCEPT_COUNT,
      maxRegenerationRounds: 1,
      reason: 'user-requested',
    };
  }

  const complexity = input.complexity ?? 'medium';
  const explorationBreadth = input.explorationBreadth ?? 'balanced';
  const breadthAdjustment = explorationBreadth === 'broad' ? 2 : 0;
  const targetCount = boundedCount(baseCount(complexity) + breadthAdjustment);

  return {
    targetCount,
    batchSize: targetCount,
    minimum: MINIMUM_CONCEPT_COUNT,
    maximum: MAXIMUM_CONCEPT_COUNT,
    maxRegenerationRounds: 1,
    reason: countReason(complexity, explorationBreadth),
  };
}
