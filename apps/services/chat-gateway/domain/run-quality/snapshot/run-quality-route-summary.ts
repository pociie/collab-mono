import type {
  WorkflowObservation,
} from './run-quality-runtime-snapshots.js';
import type {
  RunQualityRouteSummary,
} from './run-quality-snapshot-types.js';

export class RunQualityRouteSummaryProjection {
  static from(observations: readonly WorkflowObservation[]): readonly RunQualityRouteSummary[] {
    const summaries = new Map<string, RunQualityRouteSummary>();
    for (const observation of observations) {
      const routeKind = observation.policy?.routeKind;
      if (!routeKind) continue;
      const current = summaries.get(routeKind) ?? {
        routeKind,
        topology: observation.policy?.routeTopology,
        classifier: observation.policy?.routeClassifier,
        observationCount: 0,
        missingContextCount: 0,
        policyAdjustmentCount: 0,
        approvalRequiredCount: 0,
        completedCount: 0,
        errorCount: 0,
      };
      summaries.set(routeKind, {
        ...current,
        topology: current.topology ?? observation.policy?.routeTopology,
        classifier: current.classifier ?? observation.policy?.routeClassifier,
        observationCount: current.observationCount + 1,
        missingContextCount: current.missingContextCount + (observation.policy?.missingContextKindCount ?? 0),
        policyAdjustmentCount: current.policyAdjustmentCount + (observation.policy?.routingPolicyAdjustmentCount ?? 0),
        approvalRequiredCount: current.approvalRequiredCount + (observation.outcome === 'approval_required' ? 1 : 0),
        completedCount: current.completedCount + (observation.outcome === 'completed' ? 1 : 0),
        errorCount: current.errorCount + (observation.outcome === 'error' ? 1 : 0),
      });
    }
    return [...summaries.values()];
  }
}
