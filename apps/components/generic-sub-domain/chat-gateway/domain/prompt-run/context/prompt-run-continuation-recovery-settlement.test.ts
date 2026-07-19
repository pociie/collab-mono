import { describe, expect, it } from 'vitest';
import {
  PromptRunContinuationRecoverySettlement,
} from '../index.js';

const signal = {
  present: true,
  phrases: ['continue'],
  scopeHint: 'previous_session' as const,
  confidence: 0.92,
  shouldRequireStateMatch: true,
};

describe('PromptRunContinuationRecoverySettlement', () => {
  it('settles continuation state and matching handoff reload requests together', () => {
    const settlement = PromptRunContinuationRecoverySettlement.recover({
      signal,
      requestRef: {
        id: 'req-1',
        label: 'Original request',
      },
      instruction: 'Continue the documentation task',
      routeContext: {
        id: 'route-1',
        routeKind: 'model_response',
        topology: 'direct',
        evidenceRefs: ['evidence-1'],
        requiredContextKinds: ['workspace_file'],
        optionalContextKinds: ['session_continuation'],
      },
      contextRefs: [{
        kind: 'workspace_file',
        path: 'docs/a.md',
        name: 'a.md',
        label: 'a.md',
      }],
      recallHits: [{
        kind: 'run_output',
        refId: 'run-1',
        source: 'run',
        excerpt: 'Previous output',
        createdAt: Date.parse('2026-06-30T00:00:00.000Z'),
      }],
      handoffReloadRequests: [{
        id: 'reload-1',
        runId: 'run-1',
        requestRefId: 'req-1',
        severity: 'blocking',
        reason: 'missing_evidence',
        summary: 'Need workspace file',
        missingEvidence: ['workspace_file'],
        reloadPlan: {
          requiredContextKinds: ['workspace_file'],
          includeRefs: ['ctx-1'],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: true,
        },
        status: 'open',
        createdAt: '2026-06-30T00:00:00.000Z',
      }],
      now: new Date('2026-06-30T00:00:00.000Z'),
    });

    const snapshot = settlement.snapshot();

    expect(snapshot.continuationState).toMatchObject({
      id: 'continuation-req-1',
      status: 'active',
      decisions: [{
        id: 'decision-route-1',
        evidenceRefs: ['evidence-1'],
      }],
    });
    expect(snapshot.continuationState?.reusableContextRefs).toHaveLength(2);
    expect(snapshot.handoffReload).toEqual({
      requests: [
        expect.objectContaining({
          id: 'reload-1',
        }),
      ],
      plan: expect.objectContaining({
        requestIds: ['reload-1'],
        includeRefIds: ['ctx-1'],
        requiredContextKinds: ['workspace_file'],
        requiresOperatorReview: true,
      }),
    });
  });

  it('still resolves request-scoped reload requests when no continuation signal exists', () => {
    const snapshot = PromptRunContinuationRecoverySettlement.recover({
      signal: {
        present: false,
        phrases: [],
        scopeHint: 'unknown',
        confidence: 0,
        shouldRequireStateMatch: false,
      },
      requestRef: {
        id: 'req-1',
        label: 'Original request',
      },
      instruction: 'Start fresh',
      routeContext: {
        id: 'route-1',
        routeKind: 'model_response',
        topology: 'direct',
        evidenceRefs: [],
        requiredContextKinds: [],
        optionalContextKinds: [],
      },
      handoffReloadRequests: [{
        id: 'reload-1',
        runId: 'run-1',
        requestRefId: 'req-1',
        severity: 'warning',
        reason: 'missing_evidence',
        summary: 'Need context',
        missingEvidence: [],
        reloadPlan: {
          requiredContextKinds: [],
          includeRefs: [],
          excludeRefs: [],
          preferLatestHandoff: true,
          requireOperatorReview: false,
        },
        status: 'open',
        createdAt: '2026-06-30T00:00:00.000Z',
      }],
    }).snapshot();

    expect(snapshot.continuationState).toBeUndefined();
    expect(snapshot.handoffReload.requests.map(request => request.id)).toEqual(['reload-1']);
  });
});
