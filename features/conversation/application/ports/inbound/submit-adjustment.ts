import type { AdjustmentResponse } from '../../../domain/execution/index.js';

export type AdjustmentSubmission = {
  adjustmentId: string;
  executionId: string;
  responderId: string;
  response: AdjustmentResponse;
};

export interface SubmitAdjustment {
  conduct(input: AdjustmentSubmission): void;
}
