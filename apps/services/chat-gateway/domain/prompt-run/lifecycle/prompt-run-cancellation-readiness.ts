import {
  PromptRunCancellationGuard,
  type PromptRunCancellationExecutionStep,
} from './prompt-run-cancellation-guard.js';

export class PromptRunCancellationReadiness {
  private constructor(private readonly cancelledRuns: readonly boolean[]) {}

  static fromCancellationStates(cancelledRuns: readonly boolean[]): PromptRunCancellationReadiness {
    return new PromptRunCancellationReadiness(cancelledRuns);
  }

  isCancelled(): boolean {
    return this.cancellationStep().kind === 'stop_execution';
  }

  cancellationStep(): PromptRunCancellationExecutionStep {
    return PromptRunCancellationGuard
      .fromStatuses(this.cancelledRuns)
      .executionStep();
  }
}
