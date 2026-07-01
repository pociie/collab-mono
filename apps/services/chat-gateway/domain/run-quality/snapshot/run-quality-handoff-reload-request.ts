import type {
  HandoffReloadRequest,
} from './run-quality-runtime-snapshots.js';

export class RunQualityHandoffReloadRequestProjection {
  static openRequestsFrom(requests: readonly HandoffReloadRequest[]) {
    return requests
      .filter(request => request.status === 'open')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20)
      .map(request => ({
        id: request.id,
        handoffPackageId: request.handoffPackageId,
        continuationStateId: request.continuationStateId,
        runId: request.runId,
        requestRefId: request.requestRefId,
        severity: request.severity,
        reason: request.reason,
        summary: request.summary,
        missingEvidence: request.missingEvidence,
        reloadPlan: {
          requiredContextKinds: request.reloadPlan.requiredContextKinds.map(kind => String(kind)),
          includeRefs: request.reloadPlan.includeRefs,
          excludeRefs: request.reloadPlan.excludeRefs,
          preferLatestHandoff: request.reloadPlan.preferLatestHandoff,
          requireOperatorReview: request.reloadPlan.requireOperatorReview,
        },
        status: request.status,
        createdAt: request.createdAt,
      }));
  }
}
