import type {
  HandoffReloadRequest,
  WorkflowObservation,
} from './run-quality-runtime-snapshots.js';
import type {
  RoutingObservation,
} from './run-quality-conversation-snapshots.js';

export interface RunQualityProfileSnapshot {
  readonly declarationId: string;
  readonly observations: readonly WorkflowObservation[];
  readonly signals: readonly {
    readonly metricId: string;
    readonly status: string;
    readonly currentValue: number;
    readonly threshold: string;
    readonly trend: string;
  }[];
  readonly proposals: readonly {
    readonly id: string;
    readonly signalIds: readonly string[];
    readonly status: string;
    readonly target: {
      readonly kind: string;
      readonly rationale?: string;
    };
    readonly confidence: number;
  }[];
}

export interface RunQualityRouteRecommendation {
  readonly id: string;
  readonly scope: 'user' | 'team' | 'project';
  readonly target: {
    readonly kind: string;
  };
  readonly proposedChange: unknown;
  readonly rationale: string;
  readonly evidence: readonly string[];
  readonly confidence: number;
  readonly status: 'pending' | 'accepted' | 'dismissed';
}

export interface RunQualitySnapshotProjectionInput {
  readonly profiles: readonly RunQualityProfileSnapshot[];
  readonly handoffReloadRequests: readonly HandoffReloadRequest[];
  readonly routingRecommendationDecisions: ReadonlyMap<string, 'accepted' | 'dismissed'>;
  readonly recommendRoutes: (
    observations: readonly RoutingObservation[],
  ) => readonly RunQualityRouteRecommendation[];
}

export interface RunQualityRouteSummary {
  readonly routeKind: string;
  readonly topology?: string;
  readonly classifier?: string;
  readonly observationCount: number;
  readonly missingContextCount: number;
  readonly policyAdjustmentCount: number;
  readonly approvalRequiredCount: number;
  readonly completedCount: number;
  readonly errorCount: number;
}

export interface RunQualityProjectedSnapshot {
  readonly profileCount: number;
  readonly pendingProposalCount: number;
  readonly pendingHandoffReloadRequestCount: number;
  readonly blockingHandoffReloadRequestCount: number;
  readonly handoffReloadRequests: readonly {
    readonly id: string;
    readonly handoffPackageId?: string;
    readonly continuationStateId?: string;
    readonly runId: string;
    readonly requestRefId?: string;
    readonly severity: 'info' | 'warning' | 'blocking';
    readonly reason: string;
    readonly summary: string;
    readonly missingEvidence: readonly string[];
    readonly reloadPlan: {
      readonly requiredContextKinds: readonly string[];
      readonly includeRefs: readonly string[];
      readonly excludeRefs: readonly string[];
      readonly preferLatestHandoff: boolean;
      readonly requireOperatorReview: boolean;
    };
    readonly status: 'open' | 'loaded' | 'resolved' | 'dismissed';
    readonly createdAt: string;
  }[];
  readonly profiles: readonly {
    readonly declarationId: string;
    readonly observationCount: number;
    readonly urgentSignals: readonly {
      readonly metricId: string;
      readonly status: string;
      readonly currentValue: number;
      readonly threshold: string;
      readonly trend: string;
    }[];
    readonly pendingProposals: readonly {
      readonly id: string;
      readonly signalIds: readonly string[];
      readonly targetKind: string;
      readonly rationale?: string;
      readonly confidence: number;
    }[];
    readonly routeSummaries: readonly RunQualityRouteSummary[];
    readonly routeRecommendations: readonly {
      readonly id: string;
      readonly scope: 'user' | 'team' | 'project';
      readonly targetKind: string;
      readonly proposedChange: unknown;
      readonly rationale: string;
      readonly evidence: readonly string[];
      readonly confidence: number;
      readonly status: 'pending' | 'accepted' | 'dismissed';
    }[];
  }[];
}
