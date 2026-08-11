import type {
  RuntimeCapabilityIndexSnapshot,
  RuntimeDisclosureBudgetSnapshot,
  RuntimeDisclosureRecommendationSnapshot,
  RuntimeDisclosureUsageSnapshot,
} from '../../../domain/runtime-context-discovery/index.js';

export interface RecommendRuntimeDisclosureCandidatesInput {
  readonly requestRefId: string;
  readonly requestSummary: string;
  readonly index: RuntimeCapabilityIndexSnapshot;
  readonly budget: RuntimeDisclosureBudgetSnapshot;
  readonly currentUsage?: Partial<RuntimeDisclosureUsageSnapshot>;
}

export interface RuntimeDisclosureCandidateSelector {
  recommend(
    input: RecommendRuntimeDisclosureCandidatesInput,
  ): Promise<RuntimeDisclosureRecommendationSnapshot>;
}
