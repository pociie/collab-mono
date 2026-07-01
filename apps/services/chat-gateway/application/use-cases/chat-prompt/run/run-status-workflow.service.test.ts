import { describe, expect, it, vi } from 'vitest';
import {
  RunStatusWorkflowService,
} from './run-status-workflow.service.js';

describe('RunStatusWorkflowService', () => {
  it('builds a run status snapshot with active and resolved negotiations', () => {
    const baseSnapshot = {
      now: '2026-07-01T00:00:00.000Z',
      activeOrchestratorRuns: [],
      activeSubAgentRuns: [],
      recentCompletedOrchestratorRuns: [],
      recentCompletedSubAgentRuns: [],
      recentFailedRuns: [],
      tracesByRunId: {},
      manifestsById: {},
      pendingApprovals: [],
      activeCoordinations: [],
      recentResolvedCoordinations: [],
      activeNegotiationSessions: [],
      recentResolvedNegotiationSessions: [],
    };
    const approvals = {
      pendingApprovals: vi.fn(() => [{ id: 'approval-1' }]),
    };
    const active = negotiation({ id: 'coordination-active', status: 'open' });
    const resolved = negotiation({ id: 'coordination-resolved', status: 'resolved' });
    const negotiations = {
      activeSessions: vi.fn(() => [active]),
      recentResolvedSessions: vi.fn(() => [resolved]),
    };
    const runs = {
      statusSnapshot: vi.fn(() => ({
        ...baseSnapshot,
        pendingApprovals: approvals.pendingApprovals(),
      })),
      publicStatusView: vi.fn(snapshot => ({ visibleNow: snapshot.now })),
    };

    const service = new RunStatusWorkflowService(
      approvals as never,
      negotiations as never,
      runs as never,
      publisher() as never,
    );

    const snapshot = service.snapshot();

    expect(runs.statusSnapshot).toHaveBeenCalledWith([{ id: 'approval-1' }]);
    expect(snapshot.activeNegotiationSessions).toEqual([active]);
    expect(snapshot.recentResolvedNegotiationSessions).toEqual([resolved]);
    expect(snapshot.activeCoordinations).toEqual([
      expect.objectContaining({ id: 'coordination-active', status: 'open' }),
    ]);
    expect(snapshot.recentResolvedCoordinations).toEqual([
      expect.objectContaining({ id: 'coordination-resolved', status: 'resolved' }),
    ]);
  });

  it('creates runtime inspection from the public status view', () => {
    const service = new RunStatusWorkflowService(
      { pendingApprovals: () => [] } as never,
      {
        activeSessions: () => [],
        recentResolvedSessions: () => [],
      } as never,
      {
        statusSnapshot: () => ({
          now: '2026-07-01T00:00:00.000Z',
          activeOrchestratorRuns: [],
          activeSubAgentRuns: [],
          recentCompletedOrchestratorRuns: [],
          recentCompletedSubAgentRuns: [],
          recentFailedRuns: [],
          tracesByRunId: {},
          manifestsById: {},
          pendingApprovals: [],
          activeCoordinations: [],
          recentResolvedCoordinations: [],
          activeNegotiationSessions: [],
          recentResolvedNegotiationSessions: [],
        }),
        publicStatusView: (snapshot: { readonly now: string }) => ({ inspected: snapshot.now }),
      } as never,
      publisher() as never,
    );

    expect(service.inspection()).toEqual({
      inspectedAt: '2026-07-01T00:00:00.000Z',
      status: {
        inspected: '2026-07-01T00:00:00.000Z',
      },
    });
  });

  it('publishes status snapshot and runtime inspection through the client publisher', () => {
    const projection = publisher();
    const client = { emit: vi.fn() };
    const service = new RunStatusWorkflowService(
      { pendingApprovals: () => [] } as never,
      {
        activeSessions: () => [],
        recentResolvedSessions: () => [],
      } as never,
      {
        statusSnapshot: () => ({
          now: '2026-07-01T00:00:00.000Z',
          activeOrchestratorRuns: [],
          activeSubAgentRuns: [],
          recentCompletedOrchestratorRuns: [],
          recentCompletedSubAgentRuns: [],
          recentFailedRuns: [],
          tracesByRunId: {},
          manifestsById: {},
          pendingApprovals: [],
          activeCoordinations: [],
          recentResolvedCoordinations: [],
          activeNegotiationSessions: [],
          recentResolvedNegotiationSessions: [],
        }),
        publicStatusView: () => ({ ok: true }),
      } as never,
      projection as never,
    );

    service.publishSnapshot(client as never);
    service.publishInspection(client as never);

    expect(projection.runStatusSnapshot).toHaveBeenCalledWith(
      client,
      expect.objectContaining({ now: '2026-07-01T00:00:00.000Z' }),
    );
    expect(projection.runtimeInspection).toHaveBeenCalledWith(client, {
      inspectedAt: '2026-07-01T00:00:00.000Z',
      status: { ok: true },
    });
  });
});

function publisher() {
  return {
    runStatusSnapshot: vi.fn(),
    runtimeInspection: vi.fn(),
  };
}

function negotiation(input: {
  readonly id: string;
  readonly status: 'open' | 'resolved' | 'rejected' | 'expired';
}) {
  return {
    id: input.id,
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    requestRefId: 'request-1',
    kind: 'approval' as const,
    status: input.status,
    title: 'Coordination',
    summary: 'Needs a decision',
    decisionOwner: 'user' as const,
    rounds: [],
    responses: [],
    recommendedAction: 'resume_without_approval' as const,
    createdAt: 1000,
    updatedAt: 1000,
    resolvedAt: input.status === 'open' ? undefined : 1200,
  };
}
