import type { ExecutionPolicy } from '../../../domain/workflow-declaration/index.js';

export type AdjustWorkflowPolicyOutcome = { declarationId: string };

export interface AdjustWorkflowPolicy {
  conduct(input: {
    declarationId: string;
    policy: Partial<ExecutionPolicy>;
  }): AdjustWorkflowPolicyOutcome;
}
