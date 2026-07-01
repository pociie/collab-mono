import type {
  WorkflowObservation,
} from './run-quality-runtime-snapshots.js';
import type {
  RoutingObservation,
} from './run-quality-conversation-snapshots.js';

export class RunQualityRoutingObservationProjection {
  static from(observations: readonly WorkflowObservation[]): readonly RoutingObservation[] {
    return observations.flatMap(observation => {
      const policy = observation.policy;
      if (!policy?.routeKind || !policy.routeTopology) return [];
      return [{
        requestRefId: observation.runId,
        routeKind: policy.routeKind as RoutingObservation['routeKind'],
        topology: policy.routeTopology as RoutingObservation['topology'],
        selectedAgentIds: policy.selectedAgentIds ?? [],
        modelTier: 'default',
        confidence: observation.confidence?.score ?? 0.5,
        policyAdjustmentCount: policy.routingPolicyAdjustmentCount ?? 0,
        outcome: observation.outcome === 'completed' ? 'completed'
          : observation.outcome === 'approval_required' ? 'approval_rejected'
          : policy.missingContextKindCount && policy.missingContextKindCount > 0 ? 'context_requested'
          : 'failed',
        latencyMs: observation.spans.durationMs,
      }];
    });
  }
}
