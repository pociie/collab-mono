import { describe, expect, it } from 'vitest';
import {
  CoordinationApprovalSettlement,
} from './coordination-approval-settlement.js';

describe('CoordinationApprovalSettlement', () => {
  it('exposes resolved and rejected coordination approval decisions by meaning', () => {
    const resolved = {
      kind: 'coordination_resolved' as const,
      approvalId: 'approval-1',
    };
    const rejected = {
      kind: 'coordination_rejected' as const,
      approvalId: 'approval-1',
    };

    expect(CoordinationApprovalSettlement.from(resolved).resolved()).toEqual(resolved);
    expect(CoordinationApprovalSettlement.from(resolved).rejected()).toBeUndefined();
    expect(CoordinationApprovalSettlement.from(rejected).resolved()).toBeUndefined();
    expect(CoordinationApprovalSettlement.from(rejected).rejected()).toEqual(rejected);
    expect(CoordinationApprovalSettlement.from(undefined).resolved()).toBeUndefined();
  });
});
