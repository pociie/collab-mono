import { RunQualityRouteRecommendationProjection } from './run-quality-route-recommendation.js';
import { RunQualityRouteSummaryProjection } from './run-quality-route-summary.js';
import { RunQualityRoutingObservationProjection } from './run-quality-routing-observation.js';
import type {
  RunQualityProjectedSnapshot,
  RunQualityProfileSnapshot,
  RunQualitySnapshotProjectionInput,
} from './run-quality-snapshot-types.js';

type RunQualityProjectedProfile = RunQualityProjectedSnapshot['profiles'][number];

export class RunQualityProfileSnapshotProjection {
  static from(input: {
    readonly profile: RunQualityProfileSnapshot;
    readonly routingRecommendationDecisions: RunQualitySnapshotProjectionInput['routingRecommendationDecisions'];
    readonly recommendRoutes: RunQualitySnapshotProjectionInput['recommendRoutes'];
  }): RunQualityProjectedProfile {
    const urgentSignals = input.profile.signals
      .filter(signal => signal.status !== 'pass')
      .map(signal => ({
        metricId: signal.metricId,
        status: signal.status,
        currentValue: signal.currentValue,
        threshold: signal.threshold,
        trend: signal.trend,
      }));
    const pendingProposals = input.profile.proposals
      .filter(proposal => proposal.status === 'pending')
      .map(proposal => ({
        id: proposal.id,
        signalIds: proposal.signalIds,
        targetKind: proposal.target.kind,
        rationale: proposal.target.rationale,
        confidence: proposal.confidence,
      }));
    const routingObservations = RunQualityRoutingObservationProjection.from(input.profile.observations);

    return {
      declarationId: input.profile.declarationId,
      observationCount: input.profile.observations.length,
      urgentSignals,
      pendingProposals,
      routeSummaries: RunQualityRouteSummaryProjection.from(input.profile.observations),
      routeRecommendations: RunQualityRouteRecommendationProjection.from({
        observations: routingObservations,
        routingRecommendationDecisions: input.routingRecommendationDecisions,
        recommendRoutes: input.recommendRoutes,
      }),
    };
  }
}
