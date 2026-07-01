import {
  createResolveCoordinationApprovalUseCase,
} from '../application/use-cases/resolve-coordination-approval-use-case.js';
import {
  coordinationWithAdjustmentTemplate,
} from '../domain/execution/coordination-adjustment-template.js';
import type {
  ResolveCoordinationApproval,
} from '../application/ports/inbound/resolve-coordination-approval.js';
import type {
  CoordinationRequest,
} from '../domain/execution/coordination-request.js';

export interface CoordinationFlowUseCases {
  readonly resolveCoordinationApproval: ResolveCoordinationApproval;
}

export function coordinationFlowUseCases(): CoordinationFlowUseCases {
  return {
    resolveCoordinationApproval: createResolveCoordinationApprovalUseCase(),
  };
}

export function coordinationRequestWithDecisionSurface(
  coordination: CoordinationRequest,
): CoordinationRequest {
  return coordinationWithAdjustmentTemplate(coordination);
}
