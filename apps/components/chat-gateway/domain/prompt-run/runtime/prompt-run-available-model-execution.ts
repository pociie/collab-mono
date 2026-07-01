export type PromptRunModelExecutionReadinessCandidate<
  TModelAuth = unknown,
  TGenerateAgentReply = unknown,
  TGenerateStructuredOutput = unknown,
  TEvaluateContextSufficiency = unknown,
> =
  | {
      readonly ok: true;
      readonly modelAuth: readonly TModelAuth[];
      readonly generateAgentReply: TGenerateAgentReply;
      readonly generateStructuredOutput: TGenerateStructuredOutput;
      readonly evaluateContextSufficiency?: TEvaluateContextSufficiency;
    }
  | {
      readonly ok: false;
      readonly message: string;
    };

export type PromptRunAvailableModelExecutionSnapshot<
  TReadiness extends PromptRunModelExecutionReadinessCandidate,
> =
  Extract<TReadiness, { readonly ok: true }>
  & {
    readonly evaluateContextSufficiency: NonNullable<
      Extract<TReadiness, { readonly ok: true }>['evaluateContextSufficiency']
    >;
  };

export type PromptRunAvailableModelExecutionStep<
  TReadiness extends PromptRunModelExecutionReadinessCandidate,
> =
  | {
      readonly kind: 'available';
      readonly execution: PromptRunAvailableModelExecutionSnapshot<TReadiness>;
    }
  | {
      readonly kind: 'unavailable';
      readonly message: string;
    };

export type PromptRunModelExecutionAvailabilityState<
  TReadiness extends PromptRunModelExecutionReadinessCandidate,
> =
  | {
      readonly kind: 'available';
      readonly readiness: Extract<TReadiness, { readonly ok: true }>;
    }
  | {
      readonly kind: 'unavailable';
      readonly message: string;
    };

export class PromptRunModelExecutionAvailability<
  TReadiness extends PromptRunModelExecutionReadinessCandidate,
> {
  private constructor(private readonly readiness: TReadiness) {}

  static from<TReadiness extends PromptRunModelExecutionReadinessCandidate>(
    readiness: TReadiness,
  ): PromptRunModelExecutionAvailability<TReadiness> {
    return new PromptRunModelExecutionAvailability(readiness);
  }

  state(): PromptRunModelExecutionAvailabilityState<TReadiness> {
    if (!this.readiness.ok) {
      return {
        kind: 'unavailable',
        message: this.readiness.message,
      };
    }
    return {
      kind: 'available',
      readiness: this.readiness as Extract<TReadiness, { readonly ok: true }>,
    };
  }

  unavailableMessage(): string | undefined {
    const state = this.state();
    return state.kind === 'unavailable' ? state.message : undefined;
  }
}

export class PromptRunAvailableModelExecution<
  TReadiness extends PromptRunModelExecutionReadinessCandidate,
> {
  private constructor(private readonly readiness: TReadiness) {}

  static unconfiguredMessage(): string {
    return 'Preset 설정에서 AI 모델을 구성해 주세요.';
  }

  static from<TReadiness extends PromptRunModelExecutionReadinessCandidate>(
    readiness: TReadiness,
  ): PromptRunAvailableModelExecution<TReadiness> {
    return new PromptRunAvailableModelExecution(readiness);
  }

  availability(): PromptRunAvailableModelExecutionStep<TReadiness> {
    const availability = PromptRunModelExecutionAvailability.from(this.readiness).state();
    if (availability.kind === 'unavailable') {
      return availability;
    }
    if (!availability.readiness.evaluateContextSufficiency) {
      throw new Error('Context sufficiency evaluation is not configured');
    }
    return {
      kind: 'available',
      execution: {
        ...availability.readiness,
        evaluateContextSufficiency: availability.readiness.evaluateContextSufficiency,
      } as PromptRunAvailableModelExecutionSnapshot<TReadiness>,
    };
  }

  execution(): PromptRunAvailableModelExecutionSnapshot<TReadiness> | undefined {
    const step = this.availability();
    return step.kind === 'available' ? step.execution : undefined;
  }
}
