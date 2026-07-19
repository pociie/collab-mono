import type {
  RoutingObservation,
} from './run-quality-conversation-snapshots.js';
import type {
  RunQualityRouteRecommendation,
} from './run-quality-snapshot-types.js';

export interface RunQualityRouteRecommendationProjectionInput {
  readonly observations: readonly RoutingObservation[];
  readonly routingRecommendationDecisions: ReadonlyMap<string, 'accepted' | 'dismissed'>;
  readonly recommendRoutes: (
    observations: readonly RoutingObservation[],
  ) => readonly RunQualityRouteRecommendation[];
}

export class RunQualityRouteRecommendationProjection {
  static from(input: RunQualityRouteRecommendationProjectionInput) {
    return input.recommendRoutes(input.observations)
      .map(recommendation => ({
        ...recommendation,
        status: input.routingRecommendationDecisions.get(recommendation.id) ?? recommendation.status,
      }))
      .filter(recommendation => recommendation.status === 'pending')
      .map(recommendation => ({
        id: recommendation.id,
        scope: recommendation.scope,
        targetKind: recommendation.target.kind,
        proposedChange: recommendation.proposedChange,
        rationale: recommendation.rationale,
        evidence: recommendation.evidence,
        confidence: recommendation.confidence,
        status: recommendation.status,
      }));
  }
}
