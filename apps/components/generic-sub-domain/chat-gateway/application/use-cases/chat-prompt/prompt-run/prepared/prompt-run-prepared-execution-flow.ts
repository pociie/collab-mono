import { PromptRunRuntimePreparationReadiness } from '../../../../../domain/prompt-run/index.js';

export interface PromptRunPreparedExecution<
  TSubAgentRun,
  TRunOpeningInput,
  TRuntimePreparationInput,
  TPreExecutionInterruption,
  TPreExecutionInterruptionInput,
  TPrepared extends object,
  TPreparedExecutionInput,
> {
  runOpeningInput(): TRunOpeningInput;
  runtimePreparationInput(subAgentRun: TSubAgentRun): TRuntimePreparationInput;
  preExecutionInterruptionInput(
    subAgentRun: TSubAgentRun,
    interruption: TPreExecutionInterruption,
  ): TPreExecutionInterruptionInput;
  preparedExecutionInput(subAgentRun: TSubAgentRun, prepared: TPrepared): TPreparedExecutionInput;
}

export type PromptRunPreparedExecutionResult<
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

export class PromptRunPreparedExecutionFlow<
  TSubAgentRun,
  TRunOpeningInput,
  TRuntimePreparationInput,
  TPreExecutionInterruption,
  TPreExecutionInterruptionInput,
  TPrepared extends object,
  TPreparedExecutionInput,
  TPreExecutionInterruptionOutput,
  TPreparedExecutionOutput,
> {
  private constructor(
    private readonly context: {
      readonly runOpening: {
        open(input: TRunOpeningInput): TSubAgentRun;
      };
      readonly runtimePreparation: {
        prepare(input: TRuntimePreparationInput): TPrepared;
      };
      readonly preExecutionInterruptionResponse: {
        publish(
          input: TPreExecutionInterruptionInput,
        ): TPreExecutionInterruptionOutput | Promise<TPreExecutionInterruptionOutput>;
      };
      readonly preparedExecution: {
        execute(
          input: TPreparedExecutionInput,
        ): TPreparedExecutionOutput | Promise<TPreparedExecutionOutput>;
      };
      readonly afterRunOpening?: (subAgentRun: TSubAgentRun) => void | Promise<void>;
    },
  ) {}

  static from<
    TSubAgentRun,
    TRunOpeningInput,
    TRuntimePreparationInput,
    TPreExecutionInterruption,
    TPreExecutionInterruptionInput,
    TPrepared extends object,
    TPreparedExecutionInput,
    TPreExecutionInterruptionOutput,
    TPreparedExecutionOutput,
  >(input: {
    readonly runOpening: {
      open(input: TRunOpeningInput): TSubAgentRun;
    };
    readonly runtimePreparation: {
      prepare(input: TRuntimePreparationInput): TPrepared;
    };
    readonly preExecutionInterruptionResponse: {
      publish(
        input: TPreExecutionInterruptionInput,
      ): TPreExecutionInterruptionOutput | Promise<TPreExecutionInterruptionOutput>;
    };
    readonly preparedExecution: {
      execute(
        input: TPreparedExecutionInput,
      ): TPreparedExecutionOutput | Promise<TPreparedExecutionOutput>;
    };
    readonly afterRunOpening?: (subAgentRun: TSubAgentRun) => void | Promise<void>;
  }): PromptRunPreparedExecutionFlow<
    TSubAgentRun,
    TRunOpeningInput,
    TRuntimePreparationInput,
    TPreExecutionInterruption,
    TPreExecutionInterruptionInput,
    TPrepared,
    TPreparedExecutionInput,
    TPreExecutionInterruptionOutput,
    TPreparedExecutionOutput
  > {
    return new PromptRunPreparedExecutionFlow(input);
  }

  async execute(
    execution: PromptRunPreparedExecution<
      TSubAgentRun,
      TRunOpeningInput,
      TRuntimePreparationInput,
      TPreExecutionInterruption,
      TPreExecutionInterruptionInput,
      TPrepared,
      TPreparedExecutionInput
    >,
  ): Promise<
    PromptRunPreparedExecutionResult<
      TSubAgentRun,
      TPreExecutionInterruption,
      TPrepared,
      TPreExecutionInterruptionOutput,
      TPreparedExecutionOutput
    >
  > {
    const subAgentRun = this.context.runOpening.open(execution.runOpeningInput());
    await this.context.afterRunOpening?.(subAgentRun);

    const prepared = this.context.runtimePreparation.prepare(
      execution.runtimePreparationInput(subAgentRun),
    );
    const runtimeReadiness = PromptRunRuntimePreparationReadiness.from({
      subAgentRun,
      prepared,
    });

    const interruption = runtimeReadiness.preExecutionInterruption();
    if (interruption) {
      const output = await this.context.preExecutionInterruptionResponse.publish(
        execution.preExecutionInterruptionInput(
          interruption.subAgentRun,
          interruption.interruption as TPreExecutionInterruption,
        ),
      );
      return {
        kind: 'pre_execution_interruption',
        subAgentRun: interruption.subAgentRun,
        interruption: interruption.interruption as TPreExecutionInterruption,
        output,
      };
    }

    const ready = runtimeReadiness.preparedExecution();
    if (!ready) {
      throw new Error('Runtime preparation readiness did not produce an executable state.');
    }
    const output = await this.context.preparedExecution.execute(
      execution.preparedExecutionInput(ready.subAgentRun, ready.prepared),
    );
    return {
      kind: 'ready_for_execution',
      subAgentRun: ready.subAgentRun,
      prepared: ready.prepared,
      output,
    };
  }
}
