export type AdjustmentSettledPayload = {
  adjustmentId: string;
  executionId: string;
  stepId?: string;
  workflowId?: string;
  goalId?: string;
  responderId: string;
  settledAt: Date;
};

export interface WorkflowEventListener {
  onAdjustmentSettled(payload: AdjustmentSettledPayload): void;
}
