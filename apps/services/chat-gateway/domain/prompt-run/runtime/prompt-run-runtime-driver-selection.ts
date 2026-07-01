import {
  PromptRunRuntimeFallbackProjection,
} from './prompt-run-runtime-fallback-projection.js';

export interface PromptRunRuntimeDriverResolution<TDriver, TSelection> {
  readonly driver?: TDriver | null;
  readonly selection?: TSelection | null;
  readonly error?: string;
}

export type PromptRunRuntimeDriverSelectionStep<TDriver, TSelection> =
  | {
      readonly kind: 'unavailable';
      readonly reason: string;
      readonly detail: PromptRunRuntimeDriverResolution<TDriver, TSelection>;
    }
  | {
      readonly kind: 'selected';
      readonly driver: NonNullable<TDriver>;
      readonly selection: NonNullable<TSelection>;
    };

export interface PromptRunRuntimeDriverUnavailableReason<TDriver, TSelection> {
  readonly reason: string;
  readonly detail: PromptRunRuntimeDriverResolution<TDriver, TSelection>;
}

export class PromptRunRuntimeDriverSelection<TDriver, TSelection> {
  private constructor(
    private readonly resolution: PromptRunRuntimeDriverResolution<TDriver, TSelection>,
  ) {}

  static from<TDriver, TSelection>(
    resolution: PromptRunRuntimeDriverResolution<TDriver, TSelection>,
  ): PromptRunRuntimeDriverSelection<TDriver, TSelection> {
    return new PromptRunRuntimeDriverSelection(resolution);
  }

  step(): PromptRunRuntimeDriverSelectionStep<TDriver, TSelection> {
    if (!this.resolution.driver || !this.resolution.selection) {
      return {
        kind: 'unavailable',
        reason: this.resolution.error ?? PromptRunRuntimeFallbackProjection.driverUnavailableReason(),
        detail: this.resolution,
      };
    }

    return {
      kind: 'selected',
      driver: this.resolution.driver as NonNullable<TDriver>,
      selection: this.resolution.selection as NonNullable<TSelection>,
    };
  }

  selectedDriver(): Extract<
    PromptRunRuntimeDriverSelectionStep<TDriver, TSelection>,
    { readonly kind: 'selected' }
  > | undefined {
    const step = this.step();
    return step.kind === 'selected' ? step : undefined;
  }

  unavailableReason(): PromptRunRuntimeDriverUnavailableReason<TDriver, TSelection> | undefined {
    const step = this.step();
    return step.kind === 'unavailable'
      ? {
          reason: step.reason,
          detail: step.detail,
        }
      : undefined;
  }
}
