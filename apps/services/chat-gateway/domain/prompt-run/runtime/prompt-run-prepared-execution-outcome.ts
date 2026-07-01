export type PromptRunPreparedExecutionOutcomeResult<
  TSubAgentRun,
  TPreExecutionInterruption,
  TPrepared extends object,
  TPreExecutionInterruptionOutput,
  TPreparedExecutionOutput,
> =
  | {
      readonly kind: 'pre_execution_interruption';
      readonly subAgentRun: TSubAgentRun;
      readonly interruption: TPreExecutionInterruption;
      readonly output: TPreExecutionInterruptionOutput;
    }
  | {
      readonly kind: 'ready_for_execution';
      readonly subAgentRun: TSubAgentRun;
      readonly prepared: TPrepared;
      readonly output: TPreparedExecutionOutput;
    };

export class PromptRunPreparedExecutionOutcome<
  TSubAgentRun,
  TPreExecutionInterruption,
  TPrepared extends object,
  TPreExecutionInterruptionOutput,
  TPreparedExecutionOutput,
> {
  private constructor(
    private readonly result: PromptRunPreparedExecutionOutcomeResult<
      TSubAgentRun,
      TPreExecutionInterruption,
      TPrepared,
      TPreExecutionInterruptionOutput,
      TPreparedExecutionOutput
    >,
  ) {}

  static from<
    TSubAgentRun,
    TPreExecutionInterruption,
    TPrepared extends object,
    TPreExecutionInterruptionOutput,
    TPreparedExecutionOutput,
  >(
    result: PromptRunPreparedExecutionOutcomeResult<
      TSubAgentRun,
      TPreExecutionInterruption,
      TPrepared,
      TPreExecutionInterruptionOutput,
      TPreparedExecutionOutput
    >,
  ): PromptRunPreparedExecutionOutcome<
    TSubAgentRun,
    TPreExecutionInterruption,
    TPrepared,
    TPreExecutionInterruptionOutput,
    TPreparedExecutionOutput
  > {
    return new PromptRunPreparedExecutionOutcome(result);
  }

  preExecutionInterruption(): Extract<
    PromptRunPreparedExecutionOutcomeResult<
      TSubAgentRun,
      TPreExecutionInterruption,
      TPrepared,
      TPreExecutionInterruptionOutput,
      TPreparedExecutionOutput
    >,
    { readonly kind: 'pre_execution_interruption' }
  > | undefined {
    return this.result.kind === 'pre_execution_interruption' ? this.result : undefined;
  }

  readyExecution(): Extract<
    PromptRunPreparedExecutionOutcomeResult<
      TSubAgentRun,
      TPreExecutionInterruption,
      TPrepared,
      TPreExecutionInterruptionOutput,
      TPreparedExecutionOutput
    >,
    { readonly kind: 'ready_for_execution' }
  > | undefined {
    return this.result.kind === 'ready_for_execution' ? this.result : undefined;
  }
}
