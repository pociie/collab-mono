import type {
  HandoffReloadPlan,
  HandoffReloadRequest,
  HandoffReloadRequestReason,
} from '../snapshot/run-quality-runtime-snapshots.js';

export interface StoredHandoffReloadRequestRecord {
  readonly id?: unknown;
  readonly runId?: unknown;
  readonly requestRefId?: unknown;
  readonly requestId?: unknown;
  readonly handoffPackageId?: unknown;
  readonly packageId?: unknown;
  readonly continuationStateId?: unknown;
  readonly stateId?: unknown;
  readonly severity?: unknown;
  readonly reason?: unknown;
  readonly summary?: unknown;
  readonly missingEvidence?: unknown;
  readonly reloadPlan?: unknown;
  readonly status?: unknown;
  readonly createdAt?: unknown;
  readonly detail?: unknown;
}

export interface ResolvedHandoffReloadPlan {
  readonly requests: readonly HandoffReloadRequest[];
  readonly plan?: HandoffReloadPlan;
}

export type HandoffReloadRequestApplicabilityStep =
  | {
      readonly kind: 'applicable';
      readonly reason: 'request_ref_matched' | 'continuation_state_matched' | 'unscoped_open_request';
    }
  | {
      readonly kind: 'not_applicable';
      readonly reason:
        | 'request_closed'
        | 'request_ref_mismatch'
        | 'continuation_state_mismatch'
        | 'scoped_request_without_matching_context';
    };

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function reloadReason(value: unknown): HandoffReloadRequestReason {
  return value === 'missing_evidence' ||
    value === 'stale_context_loaded' ||
    value === 'filtered_context_unexplained' ||
    value === 'verification_missing' ||
    value === 'handoff_state_mismatch' ||
    value === 'blocked_handoff_requires_review'
    ? value
    : 'missing_evidence';
}

function detailRecord(stored: StoredHandoffReloadRequestRecord): StoredHandoffReloadRequestRecord {
  return stored.detail && typeof stored.detail === 'object'
    ? stored.detail as StoredHandoffReloadRequestRecord
    : {};
}

export class StoredHandoffReloadRequest {
  static parse(value: unknown): HandoffReloadRequest | undefined {
    if (!value || typeof value !== 'object') return undefined;
    const stored = value as StoredHandoffReloadRequestRecord;
    const detail = detailRecord(stored);
    const id = typeof stored.id === 'string' ? stored.id
      : typeof detail.id === 'string' ? detail.id
        : typeof detail.requestId === 'string' ? detail.requestId
          : undefined;
    const runId = typeof stored.runId === 'string' ? stored.runId
      : typeof detail.runId === 'string' ? detail.runId
        : undefined;
    if (!id || !runId) return undefined;
    const severity = stored.severity === 'blocking' || stored.severity === 'warning' || stored.severity === 'info'
      ? stored.severity
      : detail.severity === 'blocking' || detail.severity === 'warning' || detail.severity === 'info'
        ? detail.severity
        : 'warning';
    const status = stored.status === 'loaded' || stored.status === 'resolved' || stored.status === 'dismissed'
      ? stored.status
      : detail.status === 'loaded' || detail.status === 'resolved' || detail.status === 'dismissed'
        ? detail.status
        : 'open';
    const reloadPlan = stored.reloadPlan && typeof stored.reloadPlan === 'object'
      ? stored.reloadPlan as HandoffReloadRequest['reloadPlan']
      : detail.reloadPlan && typeof detail.reloadPlan === 'object'
        ? detail.reloadPlan as HandoffReloadRequest['reloadPlan']
        : {
          requiredContextKinds: [],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: severity === 'blocking',
        };
    return {
      id,
      runId,
      requestRefId: typeof stored.requestRefId === 'string' ? stored.requestRefId : typeof detail.requestRefId === 'string' ? detail.requestRefId : undefined,
      handoffPackageId: typeof stored.handoffPackageId === 'string' ? stored.handoffPackageId
        : typeof detail.handoffPackageId === 'string' ? detail.handoffPackageId
          : typeof detail.packageId === 'string' ? detail.packageId
            : undefined,
      continuationStateId: typeof stored.continuationStateId === 'string' ? stored.continuationStateId
        : typeof detail.continuationStateId === 'string' ? detail.continuationStateId
          : typeof detail.stateId === 'string' ? detail.stateId
            : undefined,
      severity,
      reason: reloadReason(stored.reason ?? detail.reason),
      summary: typeof stored.summary === 'string' ? stored.summary : typeof detail.summary === 'string' ? detail.summary : 'handoff reload requested',
      missingEvidence: stringArray(stored.missingEvidence).length ? stringArray(stored.missingEvidence) : stringArray(detail.missingEvidence),
      reloadPlan,
      suggestedHandoffUpdate: undefined,
      status,
      createdAt: typeof stored.createdAt === 'string' ? stored.createdAt : typeof detail.createdAt === 'string' ? detail.createdAt : new Date().toISOString(),
    };
  }
}

export class HandoffReloadRequestResolution {
  static resolve(input: {
    readonly requests: readonly HandoffReloadRequest[];
    readonly requestRefId: string;
    readonly continuationStateId?: string;
    readonly limit?: number;
  }): ResolvedHandoffReloadPlan {
    const selected = input.requests
      .filter(request => HandoffReloadRequestResolution.applicabilityStep({
        request,
        requestRefId: input.requestRefId,
        continuationStateId: input.continuationStateId,
      }).kind === 'applicable')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, input.limit ?? 5);
    if (selected.length === 0) return { requests: [] };
    return {
      requests: selected,
      plan: {
        requestIds: selected.map(request => request.id),
        includeRefIds: [...new Set(selected.flatMap(request => request.reloadPlan.includeRefs))],
        excludeRefIds: [...new Set(selected.flatMap(request => request.reloadPlan.excludeRefs))],
        requiredContextKinds: [...new Set(selected.flatMap(request => request.reloadPlan.requiredContextKinds))],
        requiresOperatorReview: selected.some(request => request.reloadPlan.requireOperatorReview || request.severity === 'blocking'),
      },
    };
  }

  static appliesTo(input: {
    readonly request: HandoffReloadRequest;
    readonly requestRefId: string;
    readonly continuationStateId?: string;
  }): boolean {
    return HandoffReloadRequestResolution.applicabilityStep(input).kind === 'applicable';
  }

  static applicabilityStep(input: {
    readonly request: HandoffReloadRequest;
    readonly requestRefId: string;
    readonly continuationStateId?: string;
  }): HandoffReloadRequestApplicabilityStep {
    if (input.request.status !== 'open') {
      return {
        kind: 'not_applicable',
        reason: 'request_closed',
      };
    }
    if (input.request.requestRefId) {
      return input.request.requestRefId === input.requestRefId
        ? {
            kind: 'applicable',
            reason: 'request_ref_matched',
          }
        : {
            kind: 'not_applicable',
            reason: 'request_ref_mismatch',
          };
    }
    if (input.request.continuationStateId) {
      return input.continuationStateId === input.request.continuationStateId
        ? {
            kind: 'applicable',
            reason: 'continuation_state_matched',
          }
        : {
            kind: 'not_applicable',
            reason: input.continuationStateId
              ? 'continuation_state_mismatch'
              : 'scoped_request_without_matching_context',
          };
    }
    return {
      kind: 'applicable',
      reason: 'unscoped_open_request',
    };
  }
}
