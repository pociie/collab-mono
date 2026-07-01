export type PromptRunRuntimePreparationReadinessStep<
  TSubAgentRun,
  TPrepared,
> =
  | {
      readonly kind: 'pre_execution_interruption';
      readonly subAgentRun: TSubAgentRun;
      readonly interruption: NonNullable<
        TPrepared extends { readonly preExecutionBlock?: infer TBlock }
          ? TBlock
          : never
      >;
    }
  | {
      readonly kind: 'ready_for_execution';
      readonly subAgentRun: TSubAgentRun;
      readonly prepared: TPrepared;
    };

export interface PromptRunRuntimePreExecutionInterruption<TSubAgentRun, TInterruption> {
  readonly subAgentRun: TSubAgentRun;
  readonly interruption: TInterruption;
}

export interface PromptRunRuntimePreparedExecution<TSubAgentRun, TPrepared> {
  readonly subAgentRun: TSubAgentRun;
  readonly prepared: TPrepared;
}

export class PromptRunRuntimePreparationReadiness<
  TSubAgentRun,
  TPrepared extends object,
> {
  private constructor(private readonly input: {
    readonly subAgentRun: TSubAgentRun;
    readonly prepared: TPrepared;
  }) {}

  static from<
    TSubAgentRun,
    TPrepared extends object,
  >(input: {
    readonly subAgentRun: TSubAgentRun;
    readonly prepared: TPrepared;
  }): PromptRunRuntimePreparationReadiness<TSubAgentRun, TPrepared> {
    return new PromptRunRuntimePreparationReadiness(input);
  }

  step(): PromptRunRuntimePreparationReadinessStep<TSubAgentRun, TPrepared> {
    const preExecutionBlock = (
      this.input.prepared as { readonly preExecutionBlock?: unknown }
    ).preExecutionBlock;
    if (preExecutionBlock) {
      return {
        kind: 'pre_execution_interruption',
        subAgentRun: this.input.subAgentRun,
        interruption: preExecutionBlock as NonNullable<
          TPrepared extends { readonly preExecutionBlock?: infer TBlock }
            ? TBlock
            : never
        >,
      };
    }
    return {
      kind: 'ready_for_execution',
      subAgentRun: this.input.subAgentRun,
      prepared: this.input.prepared,
    };
  }

  preExecutionInterruption(): PromptRunRuntimePreExecutionInterruption<
    TSubAgentRun,
    NonNullable<TPrepared extends { readonly preExecutionBlock?: infer TBlock } ? TBlock : never>
  > | undefined {
    const step = this.step();
    return step.kind === 'pre_execution_interruption'
      ? {
          subAgentRun: step.subAgentRun,
          interruption: step.interruption,
        }
      : undefined;
  }

  preparedExecution(): PromptRunRuntimePreparedExecution<TSubAgentRun, TPrepared> | undefined {
    const step = this.step();
    return step.kind === 'ready_for_execution'
      ? {
          subAgentRun: step.subAgentRun,
          prepared: step.prepared,
        }
      : undefined;
  }
}
