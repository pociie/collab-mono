import type {
  AgentEntryItem,
  GenerateWorkflowPlanInput,
  GoalSummaryItem,
  HarnessContextItem,
  HarnessFlowItem,
  PersonalOverrideItem,
  WorkAreaRole,
  WorkflowPlan,
  WorkflowPlanGate,
  WorkflowPlanStep,
  WorkflowPlanTrigger,
  WorkflowWarning,
} from '../../../domain/workflow-declaration/index.js';

export type {
  AgentEntryItem,
  GenerateWorkflowPlanInput,
  GoalSummaryItem,
  HarnessContextItem,
  HarnessFlowItem,
  PersonalOverrideItem,
  WorkAreaRole,
  WorkflowPlan,
  WorkflowPlanGate,
  WorkflowPlanStep,
  WorkflowPlanTrigger,
  WorkflowWarning,
};

export interface GenerateWorkflowPlanOptions {
  onAttempt?: (attempt: number, maxAttempts: number) => void;
}

export interface GenerateWorkflowPlan {
  execute(
    input: GenerateWorkflowPlanInput,
    options?: GenerateWorkflowPlanOptions,
  ): Promise<WorkflowPlan>;
}
