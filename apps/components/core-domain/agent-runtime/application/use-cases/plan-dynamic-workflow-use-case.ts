import type {
  DynamicWorkflowPlan,
  PlanDynamicWorkflow,
  PlanDynamicWorkflowInput,
} from '../ports/inbound/plan-dynamic-workflow.js';
import type {
  DynamicWorkflowPlanningSession,
} from '../dynamic-workflow-planning.js';

export function createPlanDynamicWorkflowUseCase(deps: {
  readonly session: DynamicWorkflowPlanningSession;
}): PlanDynamicWorkflow {
  return {
    conduct(input: PlanDynamicWorkflowInput): DynamicWorkflowPlan {
      return deps.session.plan(input);
    },
  };
}
