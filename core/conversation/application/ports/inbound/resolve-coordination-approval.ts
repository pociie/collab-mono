import type { CoordinationApprovalDecision } from '../../../domain/index.js';

export interface ResolveCoordinationApproval {
  conduct(input: {
    approvalId: string;
    executionId: string;
    approved: boolean;
    settledAt?: Date;
  }): CoordinationApprovalDecision;
}
