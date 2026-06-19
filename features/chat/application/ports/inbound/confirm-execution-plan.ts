import type { PlanExecution } from '../../../domain/index.js';

export interface ConfirmExecutionPlan {
  conduct(input: {
    executionId: string;
    confirmingUserId: string;
  }): PlanExecution;
}
