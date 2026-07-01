import {
  createGenerateWorkflowPlanUseCase,
} from '../application/use-cases/generate-workflow-plan-use-case.js';
import type {
  GenerateWorkflowPlan,
} from '../application/ports/inbound/generate-workflow-plan.js';
import type {
  WorkflowAIClient,
} from '../application/ports/outbound/workflow-ai-client.js';

export interface WorkflowPlanningUseCases {
  readonly generateWorkflowPlan: GenerateWorkflowPlan;
}

export function workflowPlanningUseCases(input: {
  readonly workflowClient: WorkflowAIClient;
}): WorkflowPlanningUseCases {
  return {
    generateWorkflowPlan: createGenerateWorkflowPlanUseCase(input.workflowClient),
  };
}
