import type { AdjustmentResponse } from '../execution/adjustment-surface.js';

export type WorkflowAdjustmentSettled = {
  kind: 'WorkflowAdjustmentSettled';
  adjustmentId: string;
  executionId: string;
  stepId?: string;
  /** goal 모듈이 캐시 무효화에 사용. use case에서 resolver가 제공하면 채워진다. */
  goalId?: string;
  /** journal의 workflowId 스코핑에 사용. use case에서 제공하면 채워진다. */
  workflowId?: string;
  responderId: string;
  response: AdjustmentResponse;
  settledAt: Date;
};
