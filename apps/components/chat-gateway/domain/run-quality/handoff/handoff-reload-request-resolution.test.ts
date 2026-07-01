import { describe, expect, it } from 'vitest';
import {
  HandoffReloadRequestResolution,
  StoredHandoffReloadRequest,
} from './handoff-reload-request-resolution.js';

describe('HandoffReloadRequestResolution', () => {
  it('parses stored reload request records with nested detail fallbacks', () => {
    expect(StoredHandoffReloadRequest.parse({
      detail: {
        requestId: 'reload-1',
        runId: 'run-1',
        requestRefId: 'req-1',
        packageId: 'handoff-1',
        severity: 'blocking',
        missingEvidence: ['workspace_file'],
      },
      createdAt: '2026-01-01T00:00:00.000Z',
    })).toMatchObject({
      id: 'reload-1',
      runId: 'run-1',
      requestRefId: 'req-1',
      handoffPackageId: 'handoff-1',
      severity: 'blocking',
      reason: 'missing_evidence',
      missingEvidence: ['workspace_file'],
      reloadPlan: {
        requiredContextKinds: [],
        includeRefs: [],
        excludeRefs: [],
        preferLatestHandoff: true,
        requireOperatorReview: true,
      },
      status: 'open',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('selects open applicable reload requests and merges a reload plan', () => {
    const first = StoredHandoffReloadRequest.parse({
      id: 'reload-old',
      runId: 'run-1',
      requestRefId: 'req-1',
      severity: 'warning',
      reloadPlan: {
        requiredContextKinds: ['workspace_file'],
        includeRefs: ['ctx-1'],
        excludeRefs: ['stale-1'],
        preferLatestHandoff: true,
        requireOperatorReview: false,
      },
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const second = StoredHandoffReloadRequest.parse({
      id: 'reload-new',
      runId: 'run-1',
      continuationStateId: 'state-1',
      severity: 'blocking',
      reloadPlan: {
        requiredContextKinds: ['tool_result'],
        includeRefs: ['ctx-2'],
        excludeRefs: ['stale-1'],
        preferLatestHandoff: true,
        requireOperatorReview: false,
      },
      createdAt: '2026-01-02T00:00:00.000Z',
    });
    const dismissed = StoredHandoffReloadRequest.parse({
      id: 'reload-dismissed',
      runId: 'run-1',
      requestRefId: 'req-1',
      status: 'dismissed',
      createdAt: '2026-01-03T00:00:00.000Z',
    });

    const resolved = HandoffReloadRequestResolution.resolve({
      requests: [first, second, dismissed].filter((request): request is NonNullable<typeof request> => Boolean(request)),
      requestRefId: 'req-1',
      continuationStateId: 'state-1',
    });

    expect(resolved.requests.map(request => request.id)).toEqual(['reload-new', 'reload-old']);
    expect(resolved.plan).toEqual({
      requestIds: ['reload-new', 'reload-old'],
      includeRefIds: ['ctx-2', 'ctx-1'],
      excludeRefIds: ['stale-1'],
      requiredContextKinds: ['tool_result', 'workspace_file'],
      requiresOperatorReview: true,
    });
  });

  it('describes reload request applicability as domain steps', () => {
    const request = StoredHandoffReloadRequest.parse({
      id: 'reload-1',
      runId: 'run-1',
      requestRefId: 'req-1',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const closed = StoredHandoffReloadRequest.parse({
      id: 'reload-2',
      runId: 'run-1',
      status: 'resolved',
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    expect(request).toBeDefined();
    expect(closed).toBeDefined();
    expect(HandoffReloadRequestResolution.applicabilityStep({
      request: request!,
      requestRefId: 'req-1',
    })).toEqual({
      kind: 'applicable',
      reason: 'request_ref_matched',
    });
    expect(HandoffReloadRequestResolution.applicabilityStep({
      request: request!,
      requestRefId: 'other-req',
    })).toEqual({
      kind: 'not_applicable',
      reason: 'request_ref_mismatch',
    });
    expect(HandoffReloadRequestResolution.applicabilityStep({
      request: closed!,
      requestRefId: 'req-1',
    })).toEqual({
      kind: 'not_applicable',
      reason: 'request_closed',
    });
  });
});
