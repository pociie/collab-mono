import type { PlanExecution } from '../../../domain/execution/index.js';

export type ExecutionPlanConfirmation = {
  executionId: string;
  confirmingUserId: string;
};

export type ConfirmedExecutionPlan = PlanExecution;

export interface ConfirmExecutionPlan {
  conduct(input: ExecutionPlanConfirmation): ConfirmedExecutionPlan;
}
