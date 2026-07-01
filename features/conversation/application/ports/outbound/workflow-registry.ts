import type { AdjustmentResponse } from '../../../domain/execution/index.js';
import type { WorkflowDefinition } from '../../../domain/workflow/index.js';

export interface WorkflowRegistry {
  findDefinition(workflowId: string): WorkflowDefinition | undefined;
}

export interface AdjustmentResolver {
  resolve(input: {
    adjustmentId: string;
    response: AdjustmentResponse;
    responderId: string;
  }): void;
}
