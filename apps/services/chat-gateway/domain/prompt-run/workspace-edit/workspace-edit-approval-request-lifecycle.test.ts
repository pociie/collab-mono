import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalRequestLifecycle,
  type WorkspaceEditApprovalRequestRecord,
} from '../index.js';

type Approval = WorkspaceEditApprovalRequestRecord & {
  readonly title: string;
};

const approval = (patch: Partial<Approval> = {}): Approval => ({
  id: 'approval-1',
  orchestratorRunId: 'orch-1',
  subAgentRunId: 'sub-1',
  status: 'pending',
  title: 'Workspace edit approval',
  ...patch,
});

describe('WorkspaceEditApprovalRequestLifecycle', () => {
  it('exposes approval request state as a reusable read object', () => {
    const state = WorkspaceEditApprovalRequestLifecycle
      .from(approval())
      .state();

    expect(state.resolutionWindow()).toEqual({ kind: 'pending' });
    expect(state.runScope('orch-1')).toEqual({ kind: 'belongs_to_run', runId: 'orch-1' });
    expect(state.runScope('sub-1')).toEqual({ kind: 'belongs_to_run', runId: 'sub-1' });
    expect(state.runScope('other-run')).toEqual({ kind: 'outside_run', runId: 'other-run' });
    expect(WorkspaceEditApprovalRequestLifecycle
      .from(approval({ status: 'approved' }))
      .state()
      .resolutionWindow()).toEqual({ kind: 'closed', status: 'approved' });
  });

  it('resolves a pending approval request as an accepted workspace edit', () => {
    const resolution = WorkspaceEditApprovalRequestLifecycle.resolvePending({
      pending: { approval: approval() },
      approval: approval(),
      approved: true,
      resolvedAt: 2000,
    });

    expect(resolution).toEqual({
      outcome: 'accepted',
      approval: expect.objectContaining({
        status: 'approved',
        resolvedAt: 2000,
      }),
      pending: expect.objectContaining({
        approval: expect.objectContaining({ status: 'approved' }),
      }),
    });
  });

  it('resolves a pending approval request as a rejected workspace edit', () => {
    const resolution = WorkspaceEditApprovalRequestLifecycle.resolvePending({
      pending: { approval: approval() },
      approval: approval(),
      approved: false,
      resolvedAt: 2000,
    });

    expect(resolution).toEqual({
      outcome: 'rejected',
      approval: expect.objectContaining({
        status: 'rejected',
        resolvedAt: 2000,
      }),
      pending: expect.objectContaining({
        approval: expect.objectContaining({ status: 'rejected' }),
      }),
    });
  });

  it('treats absent or already resolved approval requests as missing', () => {
    expect(WorkspaceEditApprovalRequestLifecycle.resolvePending({
      pending: undefined,
      approval: approval(),
      approved: true,
      resolvedAt: 2000,
    })).toEqual({ outcome: 'missing' });

    expect(WorkspaceEditApprovalRequestLifecycle.resolvePending({
      pending: { approval: approval({ status: 'approved' }) },
      approval: approval({ status: 'approved' }),
      approved: true,
      resolvedAt: 2000,
    })).toEqual({ outcome: 'missing' });
  });

  it('cancels only pending approval requests that belong to the run', () => {
    expect(WorkspaceEditApprovalRequestLifecycle
      .from(approval())
      .cancellationStep({ runId: 'sub-1', resolvedAt: 3000 }))
      .toEqual({
        kind: 'cancelled',
        approval: expect.objectContaining({
          status: 'cancelled',
          resolvedAt: 3000,
        }),
      });

    expect(WorkspaceEditApprovalRequestLifecycle
      .from(approval())
      .cancellationStep({ runId: 'other-run', resolvedAt: 3000 }))
      .toEqual({
        kind: 'skipped',
        reason: 'outside_run',
      });

    expect(WorkspaceEditApprovalRequestLifecycle
      .from(approval({ status: 'approved' }))
      .cancellationStep({ runId: 'sub-1', resolvedAt: 3000 }))
      .toEqual({
        kind: 'skipped',
        reason: 'closed',
      });
  });

  it('returns the cancelled approval when cancellation is applicable', () => {
    expect(WorkspaceEditApprovalRequestLifecycle
      .from(approval())
      .cancelledApproval({ runId: 'sub-1', resolvedAt: 3000 }))
      .toEqual(expect.objectContaining({
        status: 'cancelled',
        resolvedAt: 3000,
      }));

    expect(WorkspaceEditApprovalRequestLifecycle
      .from(approval())
      .cancelledApproval({ runId: 'other-run', resolvedAt: 3000 }))
      .toBeUndefined();
  });
});
