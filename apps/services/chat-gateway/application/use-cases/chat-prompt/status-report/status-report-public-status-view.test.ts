import { describe, expect, it, vi } from 'vitest';
import {
  StatusReportPublicStatusView,
} from './status-report-public-status-view.js';

describe('StatusReportPublicStatusView', () => {
  it('builds the public status view from pending approvals and run status snapshot', () => {
    const pendingApprovals = [{ id: 'approval-1' }];
    const snapshot = { now: '2026-07-01T00:00:00.000Z' };
    const approvals = {
      pendingApprovals: vi.fn(() => pendingApprovals),
    };
    const runs = {
      statusSnapshot: vi.fn(() => snapshot),
      publicStatusView: vi.fn(input => ({ public: input })),
    };

    const view = StatusReportPublicStatusView.from({
      approvals: approvals as never,
      runs: runs as never,
    }).current();

    expect(runs.statusSnapshot).toHaveBeenCalledWith(pendingApprovals);
    expect(runs.publicStatusView).toHaveBeenCalledWith(snapshot);
    expect(view).toEqual({ public: snapshot });
  });
});
