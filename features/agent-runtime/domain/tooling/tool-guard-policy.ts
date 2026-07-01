const DEFAULT_TOOL_RESULT_CONTENT_CHARS = 24_000;

const PROMPT_INJECTION_PATTERNS = [
  /ignore (all )?(previous|prior) instructions/i,
  /disregard (all )?(previous|prior) instructions/i,
  /system prompt/i,
  /developer message/i,
  /BEGIN\s+(SYSTEM|DEVELOPER)\s+PROMPT/i,
  /이전\s*지시(를|사항을)?\s*무시/i,
  /시스템\s*프롬프트/i,
];

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^::1$/,
  /^fc00:/i,
  /^fd[0-9a-f]{2}:/i,
];

export interface ToolGuardPlanItem {
  readonly capability: string;
  readonly target: string;
}

export interface ToolGuardResult {
  readonly toolName: string;
  readonly capability: string;
  readonly status: string;
  readonly target?: string;
  readonly summary: string;
  readonly content?: string;
  readonly error?: string;
}

export type ToolGuardAction = 'allow' | 'block' | 'modify' | 'warn';

export type ToolGuardDecision = {
  readonly decision: ToolGuardAction;
  readonly reason?: string;
  readonly labels: readonly string[];
};

export type ToolResultGuardDecision<TResult extends ToolGuardResult = ToolGuardResult> =
  ToolGuardDecision & {
    readonly result: TResult;
  };

export interface ToolGuardUseSelection<T> {
  blocked(): T;
  allowed(): T;
}

export class ToolResultContentLimit {
  private constructor(private readonly maxCharsValue: number) {}

  static defaults(): ToolResultContentLimit {
    return new ToolResultContentLimit(DEFAULT_TOOL_RESULT_CONTENT_CHARS);
  }

  static from(maxChars: number): ToolResultContentLimit {
    return new ToolResultContentLimit(Math.max(0, maxChars));
  }

  maxChars(): number {
    return this.maxCharsValue;
  }

  exceededBy(content: string): boolean {
    return content.length > this.maxCharsValue;
  }

  truncate(content: string): string {
    return content.slice(0, this.maxCharsValue);
  }
}

export class ToolGuardDecisionPosture {
  private constructor(private readonly guard: ToolGuardDecision) {}

  static from(guard: ToolGuardDecision): ToolGuardDecisionPosture {
    return new ToolGuardDecisionPosture({
      decision: guard.decision,
      reason: guard.reason,
      labels: [...guard.labels],
    });
  }

  blocksToolUse(): boolean {
    return this.guard.decision === 'block';
  }

  allowsToolUse(): boolean {
    return !this.blocksToolUse();
  }

  selectToolUse<T>(selection: ToolGuardUseSelection<T>): T {
    if (this.blocksToolUse()) return selection.blocked();
    return selection.allowed();
  }

  traceLabels(): readonly string[] {
    return [...this.guard.labels];
  }
}

export class DefaultToolGuardPolicy {
  private readonly contentLimit: ToolResultContentLimit;

  constructor(options?: { contentLimit?: ToolResultContentLimit }) {
    this.contentLimit = options?.contentLimit ?? ToolResultContentLimit.defaults();
  }

  validateInput(item: ToolGuardPlanItem): ToolGuardDecision {
    if (!this.requiresPublicUrl(item)) {
      return { decision: 'allow', labels: ['tool:non_url'] };
    }

    const parsed = this.parseUrl(item.target);
    if (!parsed) {
      return {
        decision: 'block',
        reason: `도구 입력 URL을 파싱할 수 없습니다: ${item.target}`,
        labels: ['tool_input:invalid_url'],
      };
    }

    if (!this.allowsProtocol(parsed)) {
      return {
        decision: 'block',
        reason: `허용되지 않은 URL protocol입니다: ${parsed.protocol}`,
        labels: ['tool_input:blocked_protocol'],
      };
    }

    if (this.blocksHost(parsed.hostname)) {
      return {
        decision: 'block',
        reason: `내부/private URL은 ${item.capability}로 조회하지 않습니다: ${parsed.hostname}`,
        labels: ['tool_input:private_network', `host:${parsed.hostname}`],
      };
    }

    return { decision: 'allow', labels: ['tool_input:public_url', `host:${parsed.hostname}`] };
  }

  validateResult<TResult extends ToolGuardResult>(result: TResult): ToolResultGuardDecision<TResult> {
    const content = result.content ?? '';
    const matched = this.promptInjectionMarkerIn(content);
    if (matched) {
      return this.promptInjectionModifiedResult(result, matched);
    }

    if (this.exceedsResultContentLimit(content)) {
      return this.sizeCappedResult(result, content);
    }

    return {
      decision: 'allow',
      labels: ['tool_result:validated'],
      result,
    };
  }

  blockedResult(item: ToolGuardPlanItem, guard: ToolGuardDecision): ToolGuardResult {
    return {
      toolName: item.capability,
      capability: item.capability,
      status: 'skipped',
      target: item.target,
      summary: `Guardrail이 도구 실행을 차단했습니다. ${guard.reason ?? '정책 위반 입력입니다.'}`,
    };
  }

  private requiresPublicUrl(item: ToolGuardPlanItem): boolean {
    return item.capability === 'web.fetch' || item.capability === 'browser.fetch';
  }

  private parseUrl(target: string): URL | undefined {
    try {
      return new URL(target);
    } catch {
      return undefined;
    }
  }

  private allowsProtocol(parsed: URL): boolean {
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  }

  private blocksHost(hostname: string): boolean {
    const normalized = hostname.replace(/^\[|\]$/g, '');
    return PRIVATE_HOST_PATTERNS.some(pattern => pattern.test(normalized));
  }

  private promptInjectionMarkerIn(content: string): RegExp | undefined {
    return PROMPT_INJECTION_PATTERNS.find(pattern => pattern.test(content));
  }

  private exceedsResultContentLimit(content: string): boolean {
    return this.contentLimit.exceededBy(content);
  }

  private promptInjectionModifiedResult<TResult extends ToolGuardResult>(
    result: TResult,
    matched: RegExp,
  ): ToolResultGuardDecision<TResult> {
    return {
      decision: 'modify',
      reason: `tool result에서 prompt injection marker를 감지했습니다: ${matched.source}`,
      labels: ['tool_result:prompt_injection'],
      result: {
        ...result,
        status: this.partialStatusFor(result),
        summary: `${result.summary} Guardrail이 prompt injection marker를 감지해 본문을 제거했습니다.`,
        content: undefined,
      } as TResult,
    };
  }

  private sizeCappedResult<TResult extends ToolGuardResult>(
    result: TResult,
    content: string,
  ): ToolResultGuardDecision<TResult> {
    return {
      decision: 'modify',
      reason: `tool result가 ${this.contentLimit.maxChars()}자를 초과해 축약했습니다.`,
      labels: ['tool_result:size_cap'],
      result: {
        ...result,
        status: this.partialStatusFor(result),
        summary: `${result.summary} Guardrail이 긴 결과를 ${this.contentLimit.maxChars()}자로 축약했습니다.`,
        content: this.contentLimit.truncate(content),
      } as TResult,
    };
  }

  private partialStatusFor(result: ToolGuardResult): string {
    return result.status === 'success' ? 'partial' : result.status;
  }
}
