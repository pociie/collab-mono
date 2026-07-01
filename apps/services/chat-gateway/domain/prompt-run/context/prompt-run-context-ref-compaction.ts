export interface PromptRunContextRefCompactionSnapshot<TContextRef> {
  readonly refs: readonly TContextRef[];
  readonly compactedKinds: readonly string[];
}

export class PromptRunContextRefCompaction<TContextRef> {
  private constructor(private readonly refs: readonly TContextRef[]) {}

  static from<TContextRef>(refs: readonly TContextRef[]): PromptRunContextRefCompaction<TContextRef> {
    return new PromptRunContextRefCompaction(refs);
  }

  snapshot(): PromptRunContextRefCompactionSnapshot<TContextRef> {
    return {
      refs: [...this.refs],
      compactedKinds: [],
    };
  }
}
