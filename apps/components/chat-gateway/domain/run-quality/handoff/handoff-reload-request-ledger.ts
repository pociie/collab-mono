import type {
  HandoffContextPackage,
  HandoffReloadRequest,
} from '../snapshot/run-quality-runtime-snapshots.js';

export interface HandoffReloadTrace {
  readonly runId: string;
  readonly ts: number;
  readonly type: string;
  readonly status?: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface HandoffEvidenceGateTrace {
  readonly type: string;
  readonly status?: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface HandoffEvidenceGateEvaluation {
  readonly handoffPackage: HandoffContextPackage;
  readonly traces: readonly HandoffEvidenceGateTrace[];
}

export class HandoffReloadRequestLedger {
  private readonly requests = new Map<string, HandoffReloadRequest>();

  constructor(initialRequests: readonly HandoffReloadRequest[] = []) {
    for (const request of initialRequests) {
      this.requests.set(request.id, request);
    }
  }

  all(): readonly HandoffReloadRequest[] {
    return [...this.requests.values()];
  }

  prepareEvidenceGateEvaluations(traces: readonly HandoffReloadTrace[]): readonly HandoffEvidenceGateEvaluation[] {
    this.applyReloadLoadedTraces(traces);
    for (const request of reloadRequestsFromTrace(traces)) {
      this.requests.set(request.id, request);
    }
    return handoffPackagesFromTrace(traces).map(handoffPackage => ({
      handoffPackage,
      traces: traces.map(trace => ({
        type: trace.type,
        status: trace.status,
        summary: trace.summary,
        detail: trace.detail,
      })),
    }));
  }

  recordEvidenceGateReloadRequests(
    requests: readonly HandoffReloadRequest[],
    traces: readonly HandoffReloadTrace[],
  ): void {
    for (const request of requests) {
      this.requests.set(request.id, request);
    }
    this.applyReloadLoadedTraces(traces);
  }

  private applyReloadLoadedTraces(traces: readonly HandoffReloadTrace[]): void {
    for (const trace of traces.filter(item => item.type === 'handoff_reload_loaded')) {
      const detail = trace.detail && typeof trace.detail === 'object'
        ? trace.detail as { requestIds?: unknown; resultingHandoffPackageId?: unknown }
        : undefined;
      const requestIds = Array.isArray(detail?.requestIds)
        ? detail.requestIds.filter((item): item is string => typeof item === 'string')
        : [];
      for (const requestId of requestIds) {
        const existing = this.requests.get(requestId);
        if (!existing) continue;
        this.requests.set(requestId, {
          ...existing,
          status: 'loaded',
          suggestedHandoffUpdate: existing.suggestedHandoffUpdate ?? (
            typeof detail?.resultingHandoffPackageId === 'string'
              ? { fields: ['Context'], reason: `Loaded by ${detail.resultingHandoffPackageId}` }
              : undefined
          ),
        });
      }
    }
  }
}

function reloadRequestsFromTrace(traces: readonly HandoffReloadTrace[]): readonly HandoffReloadRequest[] {
  return traces
    .filter(trace => trace.type === 'handoff_reload_requested')
    .map(trace => handoffReloadRequestFromTrace(trace))
    .filter((request): request is HandoffReloadRequest => Boolean(request));
}

function handoffReloadRequestFromTrace(trace: HandoffReloadTrace): HandoffReloadRequest | undefined {
  const detail = trace.detail;
  if (!detail || typeof detail !== 'object') return undefined;
  const maybe = detail as {
    requestId?: unknown;
    packageId?: unknown;
    stateId?: unknown;
    severity?: unknown;
    status?: unknown;
    missingEvidence?: unknown;
    reloadPlan?: unknown;
    suggestedHandoffUpdate?: unknown;
  };
  if (typeof maybe.requestId !== 'string') return undefined;
  const severity = maybe.severity === 'blocking' || maybe.severity === 'warning' || maybe.severity === 'info'
    ? maybe.severity
    : 'warning';
  const status = maybe.status === 'loaded' || maybe.status === 'resolved' || maybe.status === 'dismissed'
    ? maybe.status
    : 'open';
  const reloadPlan = maybe.reloadPlan && typeof maybe.reloadPlan === 'object'
    ? maybe.reloadPlan as HandoffReloadRequest['reloadPlan']
    : {
      requiredContextKinds: [],
      includeRefs: [],
      excludeRefs: [],
      preferLatestHandoff: true,
      requireOperatorReview: severity === 'blocking',
    };
  return {
    id: maybe.requestId,
    handoffPackageId: typeof maybe.packageId === 'string' ? maybe.packageId : undefined,
    continuationStateId: typeof maybe.stateId === 'string' ? maybe.stateId : undefined,
    runId: trace.runId,
    severity,
    reason: 'missing_evidence',
    summary: trace.summary,
    missingEvidence: Array.isArray(maybe.missingEvidence)
      ? maybe.missingEvidence.filter((item): item is string => typeof item === 'string')
      : [],
    reloadPlan,
    suggestedHandoffUpdate: maybe.suggestedHandoffUpdate && typeof maybe.suggestedHandoffUpdate === 'object'
      ? maybe.suggestedHandoffUpdate as HandoffReloadRequest['suggestedHandoffUpdate']
      : undefined,
    status,
    createdAt: new Date(trace.ts).toISOString(),
  };
}

function handoffPackagesFromTrace(traces: readonly HandoffReloadTrace[]): readonly HandoffContextPackage[] {
  return traces
    .filter(trace => trace.type === 'handoff')
    .map(trace => handoffPackageFromTrace(trace))
    .filter((pkg): pkg is HandoffContextPackage => Boolean(pkg));
}

function handoffPackageFromTrace(trace: HandoffReloadTrace): unknown {
  const detail = trace.detail;
  if (!detail || typeof detail !== 'object') return undefined;
  const maybe = detail as {
    handoffPackage?: unknown;
    package?: unknown;
    id?: unknown;
    initialContextRefs?: unknown;
  };
  if (maybe.handoffPackage || maybe.package) return maybe.handoffPackage ?? maybe.package;
  if (typeof maybe.id === 'string' && Array.isArray(maybe.initialContextRefs)) return detail;
  return undefined;
}
