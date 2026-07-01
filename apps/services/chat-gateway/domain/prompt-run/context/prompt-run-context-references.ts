export class PromptRunContextReferences<TContextRef> {
  private constructor(private readonly refs: readonly TContextRef[]) {}

  static from<TContextRef>(
    refs: readonly TContextRef[] | undefined,
  ): PromptRunContextReferences<TContextRef> {
    return new PromptRunContextReferences(refs ?? []);
  }

  hasItems(): boolean {
    return this.refs.length > 0;
  }

  count(): number {
    return this.refs.length;
  }

  items(): readonly TContextRef[] {
    return this.refs;
  }
}
