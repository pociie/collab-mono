export type PromptRunRuntimeTextGenerationCandidate<
  TCompleted = unknown,
  TFallback = unknown,
> =
  | ({
      readonly ok: true;
    } & TCompleted)
  | ({
      readonly ok: false;
      readonly reason: string;
      readonly detail: unknown;
    } & TFallback);

export type PromptRunRuntimeTextGenerationStep<
  TGeneration extends PromptRunRuntimeTextGenerationCandidate,
> =
  | {
      readonly kind: 'completed';
      readonly generation: Extract<TGeneration, { readonly ok: true }>;
    }
  | {
      readonly kind: 'fallback_required';
      readonly generation: Extract<TGeneration, { readonly ok: false }>;
    };

export class PromptRunRuntimeTextGenerationOutcome<
  TGeneration extends PromptRunRuntimeTextGenerationCandidate,
> {
  private constructor(private readonly generation: TGeneration) {}

  static from<TGeneration extends PromptRunRuntimeTextGenerationCandidate>(
    generation: TGeneration,
  ): PromptRunRuntimeTextGenerationOutcome<TGeneration> {
    return new PromptRunRuntimeTextGenerationOutcome(generation);
  }

  completedGeneration(): Extract<TGeneration, { readonly ok: true }> | undefined {
    return this.generation.ok
      ? this.generation as Extract<TGeneration, { readonly ok: true }>
      : undefined;
  }

  fallbackGeneration(): Extract<TGeneration, { readonly ok: false }> | undefined {
    return this.generation.ok
      ? undefined
      : this.generation as Extract<TGeneration, { readonly ok: false }>;
  }

  step(): PromptRunRuntimeTextGenerationStep<TGeneration> {
    const fallbackGeneration = this.fallbackGeneration();
    if (fallbackGeneration) {
      return {
        kind: 'fallback_required',
        generation: fallbackGeneration,
      };
    }

    return {
      kind: 'completed',
      generation: this.completedGeneration() as Extract<TGeneration, { readonly ok: true }>,
    };
  }
}
