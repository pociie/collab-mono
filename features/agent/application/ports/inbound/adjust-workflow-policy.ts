import type { ExecutionPolicy } from '../../../domain/index.js';

export type AdjustWorkflowPolicyOutcome = { declarationId: string };

export interface AdjustWorkflowPolicy {
  conduct(input: {
    declarationId: string;
    policy: Partial<ExecutionPolicy>;
  }): AdjustWorkflowPolicyOutcome;
}
