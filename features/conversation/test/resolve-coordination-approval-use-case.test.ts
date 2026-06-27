import { describe, expect, it } from 'vitest';
import { createResolveCoordinationApprovalUseCase } from '../application/use-cases/resolve-coordination-approval-use-case.js';

describe('ResolveCoordinationApprovalUseCase', () => {
  it('승인을 coordination_resolved decision으로 해석한다', () => {
    const useCase = createResolveCoordinationApprovalUseCase();
    const settledAt = new Date('2026-01-01T00:00:00.000Z');

    expect(useCase.conduct({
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

  it('거절을 coordination_rejected decision으로 해석한다', () => {
    const useCase = createResolveCoordinationApprovalUseCase();
    const settledAt = new Date('2026-01-01T00:00:00.000Z');

    expect(useCase.conduct({
      approvalId: 'approval-1',
      executionId: 'exec-1',
      approved: false,
      settledAt,
    })).toEqual({
      kind: 'coordination_rejected',
      approvalId: 'approval-1',
      executionId: 'exec-1',
      rejectedAt: settledAt,
    });
  });
});
