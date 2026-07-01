import {
  CoordinationApproval,
} from '../../domain/execution/index.js';
import type { ResolveCoordinationApproval } from '../ports/inbound/resolve-coordination-approval.js';

export const createResolveCoordinationApprovalUseCase = (): ResolveCoordinationApproval => ({
  conduct(input) {
    return CoordinationApproval.settle(input).toDecision();
  },
});
