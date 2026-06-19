import type { WorkflowSpec } from '../../../domain/index.js';

export type AdjustWorkflowSpecOutcome = { declarationId: string };

export interface AdjustWorkflowSpec {
  conduct(input: {
    declarationId: string;
    spec: Partial<WorkflowSpec>;
  }): AdjustWorkflowSpecOutcome;
}
