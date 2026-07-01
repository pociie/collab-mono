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

const cloneDecision = (
  decision: CoordinationApprovalDecision,
): CoordinationApprovalDecision => decision.kind === 'coordination_resolved'
  ? {
      ...decision,
      resolvedAt: new Date(decision.resolvedAt),
    }
  : {
      ...decision,
      rejectedAt: new Date(decision.rejectedAt),
    };

export type CoordinationApprovalSettlementSnapshot = {
  readonly approvalId: string;
  readonly executionId: string;
  readonly outcome: 'resolved' | 'rejected';
  readonly settledAt: Date;
};

export class CoordinationApprovalSettlement {
  private constructor(private readonly snapshot: CoordinationApprovalSettlementSnapshot) {}

  static from(decision: CoordinationApprovalDecision): CoordinationApprovalSettlement {
    return new CoordinationApprovalSettlement(decision.kind === 'coordination_resolved'
      ? {
          approvalId: decision.approvalId,
          executionId: decision.executionId,
          outcome: 'resolved',
          settledAt: new Date(decision.resolvedAt),
        }
      : {
          approvalId: decision.approvalId,
          executionId: decision.executionId,
          outcome: 'rejected',
          settledAt: new Date(decision.rejectedAt),
        });
  }

  isResolved(): boolean {
    return this.snapshot.outcome === 'resolved';
  }

  isRejected(): boolean {
    return this.snapshot.outcome === 'rejected';
  }

  settledAt(): Date {
    return new Date(this.snapshot.settledAt);
  }

  toSnapshot(): CoordinationApprovalSettlementSnapshot {
    return {
      ...this.snapshot,
      settledAt: new Date(this.snapshot.settledAt),
    };
  }
}

export class CoordinationApproval {
  private constructor(private readonly decision: CoordinationApprovalDecision) {}

  static settle(input: {
    approvalId: string;
    executionId: string;
    approved: boolean;
    settledAt?: Date;
  }): CoordinationApproval {
    const settledAt = input.settledAt ?? new Date();
    return new CoordinationApproval(input.approved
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
        });
  }

  settlement(): CoordinationApprovalSettlement {
    return CoordinationApprovalSettlement.from(this.decision);
  }

  isResolved(): boolean {
    return this.settlement().isResolved();
  }

  isRejected(): boolean {
    return this.settlement().isRejected();
  }

  settledAt(): Date {
    return this.settlement().settledAt();
  }

  toDecision(): CoordinationApprovalDecision {
    return cloneDecision(this.decision);
  }
}

export function coordinationApprovalSettled(input: {
  approvalId: string;
  executionId: string;
  approved: boolean;
  settledAt?: Date;
}): CoordinationApprovalDecision {
  return CoordinationApproval.settle(input).toDecision();
}
