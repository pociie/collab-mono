import { describe, expect, it } from 'vitest';
import type {
  WorkspaceEditApprovalRequest,
} from '../../../../domain/prompt-run/index.js';
import type {
  RunStatusSnapshot,
} from '../../../../domain/prompt-run/index.js';
import {
  RunRegistryStatusProjection,
} from './run-registry-status-projection.js';

const qualitySnapshot = {
  profileCount: 1,
  pendingProposalCount: 2,
  pendingHandoffReloadRequestCount: 3,
  blockingHandoffReloadRequestCount: 4,
  handoffReloadRequests: [],
  profiles: [],
};

function baseSnapshot(pendingApprovals: readonly WorkspaceEditApprovalRequest[]): RunStatusSnapshot {
  return {
    now: new Date(0).toISOString(),
    activeOrchestratorRuns: [],
    activeSubAgentRuns: [],
    recentCompletedOrchestratorRuns: [],
    recentCompletedSubAgentRuns: [],
    recentFailedRuns: [],
    tracesByRunId: {},
    manifestsById: {},
    pendingApprovals: [...pendingApprovals],
    activeCoordinations: [],
    recentResolvedCoordinations: [],
    activeNegotiationSessions: [],
    recentResolvedNegotiationSessions: [],
  };
}

describe('RunRegistryStatusProjection', () => {
  it('enriches the run store status snapshot with quality observation', () => {
    const approval = { id: 'approval-1' } as WorkspaceEditApprovalRequest;
    const projection = RunRegistryStatusProjection.from({
      store: {
        statusSnapshot: baseSnapshot,
        publicStatusView: (snapshot: RunStatusSnapshot) => ({ now: snapshot.now }),
      } as never,
      qualityObserver: {
        qualitySnapshot: () => qualitySnapshot,
      } as never,
    });

    expect(projection.statusSnapshot([approval])).toMatchObject({
      pendingApprovals: [approval],
      quality: qualitySnapshot,
    });
  });

  it('delegates public status view projection to the run store', () => {
    const projection = RunRegistryStatusProjection.from({
      store: {
        statusSnapshot: baseSnapshot,
        publicStatusView: (snapshot: RunStatusSnapshot) => ({ inspectedAt: snapshot.now }),
      } as never,
      qualityObserver: {
        qualitySnapshot: () => qualitySnapshot,
      } as never,
    });
    const snapshot = projection.statusSnapshot([]);

    expect(projection.publicStatusView(snapshot)).toEqual({
      inspectedAt: snapshot.now,
    });
  });
});
