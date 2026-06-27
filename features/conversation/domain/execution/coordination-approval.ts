export type CoordinationApprovalDecision =
  | {
      kind: 'coordination_resolved';
      approvalId: string;
      executionId: string;
      resolvedAt: Date;
    }
  | {
      kind: 'coordination_rejected';
      approvalId: string;
      executionId: string;
      rejectedAt: Date;
    };

export function coordinationApprovalSettled(input: {
  approvalId: string;
  executionId: string;
  approved: boolean;
  settledAt?: Date;
}): CoordinationApprovalDecision {
  const settledAt = input.settledAt ?? new Date();
  return input.approved
    ? {
        kind: 'coordination_resolved',
        approvalId: input.approvalId,
        executionId: input.executionId,
        resolvedAt: settledAt,
      }
    : {
        kind: 'coordination_rejected',
        approvalId: input.approvalId,
        executionId: input.executionId,
        rejectedAt: settledAt,
      };
}
