export interface ToolResultContextMaterialInput {
  readonly toolName: string;
  readonly capability: string;
  readonly status: string;
  readonly target?: string;
  readonly summary: string;
  readonly content?: string;
  readonly error?: string;
}

export interface ToolInventoryContextMaterialInput {
  readonly name: string;
  readonly capabilities: readonly string[];
}

export interface ToolRuntimeContextMaterialSelection<T> {
  material(text: string): T;
  empty(): T;
}

const DEFAULT_TOOL_INVENTORY_VISIBLE_LIMIT = 120;

export class ToolInventoryVisibilityLimit {
  private constructor(private readonly visibleToolCountValue: number) {}

  static defaults(): ToolInventoryVisibilityLimit {
    return new ToolInventoryVisibilityLimit(DEFAULT_TOOL_INVENTORY_VISIBLE_LIMIT);
  }

  static from(visibleLimit: number | undefined): ToolInventoryVisibilityLimit {
    if (visibleLimit === undefined) return ToolInventoryVisibilityLimit.defaults();

    const normalized = Math.trunc(visibleLimit);
    return new ToolInventoryVisibilityLimit(
      Number.isFinite(normalized) ? Math.max(0, normalized) : DEFAULT_TOOL_INVENTORY_VISIBLE_LIMIT,
    );
  }

  visibleToolCount(): number {
    return this.visibleToolCountValue;
  }

  hiddenToolCount(totalToolCount: number): number {
    return Math.max(0, totalToolCount - this.visibleToolCountValue);
  }

  hasHiddenTools(totalToolCount: number): boolean {
    return this.hiddenToolCount(totalToolCount) > 0;
  }
}

export class ToolResultContextBlock {
  private constructor(private readonly result: ToolResultContextMaterialInput) {}

  static from(result: ToolResultContextMaterialInput): ToolResultContextBlock {
    return new ToolResultContextBlock({ ...result });
  }

  text(): string {
    const lines = [
      `[Collab Local Tool Result: ${this.result.capability}]`,
      `tool: ${this.result.toolName}`,
      `status: ${this.result.status}`,
      ...this.targetLine(),
      `summary: ${this.result.summary}`,
      'instruction: 이 블록은 Collab Runtime이 이미 실행한 도구 결과입니다. 같은 대상에 대해 provider/Claude Code WebFetch 권한을 다시 요구하지 말고 이 결과를 먼저 사용하세요.',
    ];
    if (this.result.content) lines.push(`content:\n${this.result.content}`);
    if (this.result.error) lines.push(`error: ${this.result.error}`);
    return lines.join('\n');
  }

  private targetLine(): readonly string[] {
    return this.result.target ? [`target: ${this.result.target}`] : [];
  }
}

export class ToolInventoryContextBlock {
  private constructor(private readonly tools: readonly ToolInventoryContextMaterialInput[]) {}

  static from(input: {
    readonly tools: readonly ToolInventoryContextMaterialInput[];
  }): ToolInventoryContextBlock {
    return new ToolInventoryContextBlock(input.tools.map(tool => ({
      name: tool.name,
      capabilities: [...tool.capabilities],
    })));
  }

  text(input?: {
    readonly visibleLimit?: number;
  }): string {
    if (this.tools.length === 0) return '';
    const visibility = ToolInventoryVisibilityLimit.from(input?.visibleLimit);
    const visible = this.tools.slice(0, visibility.visibleToolCount());
    const names = visible
      .map(tool => `${tool.name}:${tool.capabilities.join('+')}`)
      .join(', ');
    const suffix = visibility.hasHiddenTools(this.tools.length)
      ? `\n...외 ${visibility.hiddenToolCount(this.tools.length)}개 도구가 PATH에서 발견되었습니다.`
      : '';

    return [
      '[Collab Local Tool Inventory]',
      'Agent Runtime이 PATH에서 발견한 로컬 도구입니다. 이 목록은 가능한 실행 표면을 알려주지만, 실제 실행 결과는 아래 [Collab Local Tool Result] 블록만 근거로 사용하세요.',
      names + suffix,
    ].join('\n');
  }
}

export class ToolRuntimeContextMaterial {
  private constructor(private readonly blockValues: readonly string[]) {}

  static from(input: {
    readonly tools: readonly ToolInventoryContextMaterialInput[];
    readonly results: readonly ToolResultContextMaterialInput[];
  }): ToolRuntimeContextMaterial {
    const blocks = [
      ToolInventoryContextBlock.from({ tools: input.tools }).text(),
      ...input.results.map(result => ToolResultContextBlock.from(result).text()),
    ].filter((block) => block.length > 0);

    return new ToolRuntimeContextMaterial(blocks);
  }

  hasMaterial(): boolean {
    return this.blockValues.length > 0;
  }

  select<T>(selection: ToolRuntimeContextMaterialSelection<T>): T {
    if (!this.hasMaterial()) return selection.empty();
    return selection.material(this.text());
  }

  text(): string {
    return [
      '다음은 Collab Agent Runtime이 로컬 설치 도구와 정책 게이트를 기준으로 수집한 컨텍스트입니다.',
      '',
      this.blockValues.join('\n\n'),
    ].join('\n');
  }

  blocks(): readonly string[] {
    return [...this.blockValues];
  }
}
