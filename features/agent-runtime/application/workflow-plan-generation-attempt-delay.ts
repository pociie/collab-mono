import type {
  WorkflowPlanGenerationRetrySchedule,
} from '../domain/workflow-declaration/index.js';
import {
  WorkflowPlanGenerationRetryDelay,
} from '../domain/workflow-declaration/index.js';

export type WorkflowPlanGenerationAttempt =
  ReturnType<WorkflowPlanGenerationRetrySchedule['attempts']>[number];

export interface WorkflowPlanGenerationAttemptDelay {
  wait(attempt: WorkflowPlanGenerationAttempt): Promise<void>;
}

export class TimerWorkflowPlanGenerationAttemptDelay implements WorkflowPlanGenerationAttemptDelay {
  async wait(attempt: WorkflowPlanGenerationAttempt): Promise<void> {
    return WorkflowPlanGenerationRetryDelay.fromAttempt(attempt).select<Promise<void>>({
      immediate: () => Promise.resolve(),
      delayed: (delayMs) => new Promise(resolve => setTimeout(resolve, delayMs)),
    });
  }
}
