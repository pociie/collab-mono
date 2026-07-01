import {
  createMaterializeDynamicWorkflowPlanUseCase,
  createValidateDynamicWorkflowPlanUseCase,
} from '../application/use-cases/materialize-dynamic-workflow-use-case.js';
import type {
  MaterializeDynamicWorkflowPlan,
  ValidateDynamicWorkflowPlan,
} from '../application/ports/inbound/plan-dynamic-workflow.js';

export function validateDynamicWorkflowPlanUseCase(): ValidateDynamicWorkflowPlan {
  return createValidateDynamicWorkflowPlanUseCase();
}

export function materializeDynamicWorkflowPlanUseCase(input: {
  readonly validator?: ValidateDynamicWorkflowPlan;
} = {}): MaterializeDynamicWorkflowPlan {
  return createMaterializeDynamicWorkflowPlanUseCase({
    validator: input.validator ?? validateDynamicWorkflowPlanUseCase(),
  });
}
