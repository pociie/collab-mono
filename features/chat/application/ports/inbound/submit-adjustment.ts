import type { AdjustmentResponse } from '../../../domain/index.js';

export interface SubmitAdjustment {
  conduct(input: {
    adjustmentId: string;
    executionId: string;
    responderId: string;
    response: AdjustmentResponse;
  }): void;
}
