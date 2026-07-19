export interface PromptRunTextStreamCandidate {
  readonly cancelled: boolean;
}

export type PromptRunTextStreamStep<
  TStream extends PromptRunTextStreamCandidate,
> =
  | {
      readonly kind: 'completed';
      readonly stream: TStream & { readonly cancelled: false };
    }
  | {
      readonly kind: 'cancelled';
      readonly stream: TStream & { readonly cancelled: true };
    };

export class PromptRunTextStreamOutcome<
  TStream extends PromptRunTextStreamCandidate,
> {
  private constructor(private readonly consumedStream: TStream) {}

  static from<TStream extends PromptRunTextStreamCandidate>(
    stream: TStream,
  ): PromptRunTextStreamOutcome<TStream> {
    return new PromptRunTextStreamOutcome(stream);
  }

  stream(): TStream {
    return this.consumedStream;
  }

  isCancelled(): boolean {
    return this.consumedStream.cancelled;
  }

  completedStream(): (TStream & { readonly cancelled: false }) | undefined {
    return this.isCancelled()
      ? undefined
      : this.consumedStream as TStream & { readonly cancelled: false };
  }

  step(): PromptRunTextStreamStep<TStream> {
    if (this.isCancelled()) {
      return {
        kind: 'cancelled',
        stream: this.consumedStream as TStream & { readonly cancelled: true },
      };
    }

    return {
      kind: 'completed',
      stream: this.consumedStream as TStream & { readonly cancelled: false },
    };
  }
}
