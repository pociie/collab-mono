import type { WorkflowDefinition } from '../../../domain/index.js';

export interface WorkflowRegistry {
  findDefinition(workflowId: string): WorkflowDefinition | undefined;
}

export interface AdjustmentResolver {
  resolve(input: {
    adjustmentId: string;
    response: import('../../../domain/index.js').AdjustmentResponse;
    responderId: string;
  }): void;
}
