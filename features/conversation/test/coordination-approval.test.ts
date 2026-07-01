import { describe, expect, it } from 'vitest';
import {
  CoordinationApproval,
  coordinationApprovalSettled,
} from '../domain/execution/index.js';

describe('CoordinationApproval', () => {
  it('expresses resolved and rejected settlements through domain behavior', () => {
    const resolvedAt = new Date('2026-01-01T00:00:00.000Z');
    const rejectedAt = new Date('2026-01-01T00:01:00.000Z');

    const resolved = CoordinationApproval.settle({
      approvalId: 'approval-1',
      executionId: 'exec-1',
      approved: true,
      settledAt: resolvedAt,
    });
    const rejected = CoordinationApproval.settle({
      approvalId: 'approval-2',
      executionId: 'exec-2',
      approved: false,
      settledAt: rejectedAt,
    });

    expect(resolved.isResolved()).toBe(true);
    expect(resolved.isRejected()).toBe(false);
    expect(resolved.settledAt()).toEqual(resolvedAt);
    expect(resolved.settlement().toSnapshot()).toEqual({
      approvalId: 'approval-1',
      executionId: 'exec-1',
      outcome: 'resolved',
      settledAt: resolvedAt,
    });
    expect(rejected.isResolved()).toBe(false);
    expect(rejected.isRejected()).toBe(true);
    expect(rejected.settledAt()).toEqual(rejectedAt);
    expect(rejected.settlement().toSnapshot()).toEqual({
      approvalId: 'approval-2',
      executionId: 'exec-2',
      outcome: 'rejected',
      settledAt: rejectedAt,
    });
  });

  it('returns isolated decision snapshots', () => {
    const settledAt = new Date('2026-01-01T00:00:00.000Z');
    const approval = CoordinationApproval.settle({
      approvalId: 'approval-1',
      executionId: 'exec-1',
      approved: true,
      settledAt,
    });

    const snapshot = approval.toDecision();
    if (snapshot.kind !== 'coordination_resolved') throw new Error('Expected resolved decision');
    snapshot.resolvedAt.setUTCFullYear(2030);

    expect(approval.settledAt()).toEqual(settledAt);
  });

  it('keeps the functional compatibility helper delegated to the domain object', () => {
    const settledAt = new Date('2026-01-01T00:00:00.000Z');

    expect(coordinationApprovalSettled({
      approvalId: 'approval-1',
      executionId: 'exec-1',
      approved: true,
      settledAt,
    })).toEqual({
      kind: 'coordination_resolved',
      approvalId: 'approval-1',
      executionId: 'exec-1',
      resolvedAt: settledAt,
    });
  });
});
