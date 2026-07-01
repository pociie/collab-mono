export class PromptRunCancellationGuard {
  private constructor(private readonly cancelledRuns: readonly boolean[]) {}

  static fromStatuses(cancelledRuns: readonly boolean[]): PromptRunCancellationGuard {
    return new PromptRunCancellationGuard(cancelledRuns);
  }

  executionStep(): PromptRunCancellationExecutionStep {
    return this.cancelledRuns.some(Boolean)
      ? { kind: 'stop_execution' }
      : { kind: 'continue_execution' };
  }
}

export type PromptRunCancellationExecutionStep =
  | {
      readonly kind: 'stop_execution';
    }
  | {
      readonly kind: 'continue_execution';
    };
