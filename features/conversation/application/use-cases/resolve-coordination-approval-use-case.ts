import { coordinationApprovalSettled } from '../../domain/index.js';
import type { ResolveCoordinationApproval } from '../ports/inbound/resolve-coordination-approval.js';

export const createResolveCoordinationApprovalUseCase = (): ResolveCoordinationApproval => ({
  conduct(input) {
    return coordinationApprovalSettled(input);
  },
});
