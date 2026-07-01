export class LightRagRoutingKnowledgeQuery {
  private constructor(private readonly input: {
    readonly content: string;
    readonly workspacePath?: string;
    readonly contextRefKinds: readonly string[];
  }) {}

  static from(input: {
    readonly content: string;
    readonly workspacePath?: string;
    readonly contextRefKinds: readonly string[];
  }): LightRagRoutingKnowledgeQuery {
    return new LightRagRoutingKnowledgeQuery(input);
  }

  text(): string {
    return [
      this.input.content,
      this.input.workspacePath ? `workspacePath: ${this.input.workspacePath}` : '',
      this.input.contextRefKinds.length ? `contextRefKinds: ${this.input.contextRefKinds.join(', ')}` : '',
      'Return routing-relevant source references, policy hints, similar examples, and tool-call implications.',
    ].filter(Boolean).join('\n');
  }
}
