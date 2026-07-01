import { RunQualityHandoffReloadRequestProjection } from './run-quality-handoff-reload-request.js';
import { RunQualityProfileSnapshotProjection } from './run-quality-profile-snapshot-projection.js';
import type {
  RunQualityProjectedSnapshot,
  RunQualitySnapshotProjectionInput,
} from './run-quality-snapshot-types.js';

export type {
  RunQualityProfileSnapshot,
  RunQualityProjectedSnapshot,
  RunQualityRouteRecommendation,
  RunQualitySnapshotProjectionInput,
} from './run-quality-snapshot-types.js';

export class RunQualitySnapshotProjection {
  static from(input: RunQualitySnapshotProjectionInput): RunQualityProjectedSnapshot {
    const profiles = input.profiles.map(profile => RunQualityProfileSnapshotProjection.from({
      profile,
      routingRecommendationDecisions: input.routingRecommendationDecisions,
      recommendRoutes: input.recommendRoutes,
    }));
    const openReloadRequests = input.handoffReloadRequests
      .filter(request => request.status === 'open');

    return {
      profileCount: profiles.length,
      pendingProposalCount: profiles.reduce((sum, profile) => sum + profile.pendingProposals.length, 0),
      pendingHandoffReloadRequestCount: openReloadRequests.length,
      blockingHandoffReloadRequestCount: openReloadRequests
        .filter(request => request.severity === 'blocking')
        .length,
      handoffReloadRequests: RunQualityHandoffReloadRequestProjection.openRequestsFrom(input.handoffReloadRequests),
      profiles,
    };
  }
}
