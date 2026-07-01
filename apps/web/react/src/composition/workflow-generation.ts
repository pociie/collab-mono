import { workflowPlanningUseCases } from '@collab/feature-agent-runtime/composition';
import type { GenerateWorkflowPlan } from '@collab/feature-agent-runtime/inbound';
import type { WorkflowAIClient } from '@collab/feature-agent-runtime/read-model';

export function createWorkflowPlanGenerator(aiClient: WorkflowAIClient): GenerateWorkflowPlan {
  return workflowPlanningUseCases({ workflowClient: aiClient }).generateWorkflowPlan;
}
