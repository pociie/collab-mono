import {
  classifySecretBearingMaterial,
  DefaultSecretBearingMaterialPolicy,
  type SecretBearingMaterialFieldCategory,
  type SecretBearingMaterialFinding,
  type SecretBearingMaterialPolicy,
} from './secret-bearing-material-policy.js';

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

const TOOL_GUARD_RESULT_KEYS = new Set([
  'toolName',
  'capability',
  'status',
  'target',
  'summary',
  'content',
  'error',
]);

class InspectedToolGuardResult {
  private constructor(
    readonly toolName: string,
    readonly capability: string,
    readonly status: string,
    readonly target: string | undefined,
    readonly summary: string,
    readonly content: string | undefined,
    readonly error: string | undefined,
  ) {}

  static from(result: unknown): InspectedToolGuardResult {
    if (result === null || typeof result !== 'object') {
      throw new TypeError('tool_result_uninspectable');
    }
    const prototype = Object.getPrototypeOf(result);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError('tool_result_uninspectable');
    }

    const descriptors = new Map<string, PropertyDescriptor>();
    for (const key of Reflect.ownKeys(result)) {
      if (typeof key !== 'string' || !TOOL_GUARD_RESULT_KEYS.has(key)) {
        throw new TypeError('tool_result_uninspectable');
      }
      const descriptor = Object.getOwnPropertyDescriptor(result, key);
      if (!descriptor || !('value' in descriptor)) {
        throw new TypeError('tool_result_uninspectable');
      }
      descriptors.set(key, descriptor);
    }

    return new InspectedToolGuardResult(
      this.requiredString(descriptors, 'toolName'),
      this.requiredString(descriptors, 'capability'),
      this.requiredString(descriptors, 'status'),
      this.optionalString(descriptors, 'target'),
      this.requiredString(descriptors, 'summary'),
      this.optionalString(descriptors, 'content'),
      this.optionalString(descriptors, 'error'),
    );
  }

  resultWith<TResult extends ToolGuardResult>(
    overrides: Partial<ToolGuardResult>,
  ): TResult {
    return {
      toolName: this.toolName,
      capability: this.capability,
      status: this.status,
      target: this.target,
      summary: this.summary,
      content: this.content,
      error: this.error,
      ...overrides,
    } as TResult;
  }

  private static requiredString(
    descriptors: ReadonlyMap<string, PropertyDescriptor>,
    key: string,
  ): string {
    const value = descriptors.get(key)?.value;
    if (typeof value !== 'string') {
      throw new TypeError('tool_result_uninspectable');
    }
    return value;
  }

  private static optionalString(
    descriptors: ReadonlyMap<string, PropertyDescriptor>,
    key: string,
  ): string | undefined {
    const value = descriptors.get(key)?.value;
    if (value !== undefined && typeof value !== 'string') {
      throw new TypeError('tool_result_uninspectable');
    }
    return value;
  }
}

export class DefaultToolGuardPolicy {
  private readonly contentLimit: ToolResultContentLimit;
  private readonly secretPolicy: SecretBearingMaterialPolicy;

  constructor(options?: {
    contentLimit?: ToolResultContentLimit;
    secretPolicy?: SecretBearingMaterialPolicy;
  }) {
    this.contentLimit = options?.contentLimit ?? ToolResultContentLimit.defaults();
    this.secretPolicy = options?.secretPolicy ?? new DefaultSecretBearingMaterialPolicy();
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
    let inspected: InspectedToolGuardResult;
    try {
      inspected = InspectedToolGuardResult.from(result);
    } catch {
      return this.secretClassificationFailedResult();
    }

    const secretDecision = this.secretDecisionFor(inspected);
    if (secretDecision.kind === 'classification_failed') {
      return this.secretClassificationFailedResult();
    }
    if (secretDecision.findings.length > 0) {
      return this.secretBearingMaterialModifiedResult(inspected, secretDecision.findings);
    }

    const content = inspected.content ?? '';
    const matched = this.promptInjectionMarkerIn(content);
    if (matched) {
      return this.promptInjectionModifiedResult(inspected);
    }

    if (this.exceedsResultContentLimit(content)) {
      return this.sizeCappedResult(inspected, content);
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

  private secretDecisionFor(
    result: InspectedToolGuardResult,
  ):
    | { readonly kind: 'classified'; readonly findings: readonly SecretBearingMaterialFinding[] }
    | { readonly kind: 'classification_failed' } {
    const fields: readonly {
      readonly category: SecretBearingMaterialFieldCategory;
      readonly text: string | undefined;
    }[] = [
      { category: 'tool_result_content', text: result.content },
      { category: 'tool_result_summary', text: result.summary },
      { category: 'tool_result_error', text: result.error },
    ];

    try {
      return {
        kind: 'classified',
        findings: fields.flatMap(field =>
          field.text === undefined
            ? []
            : classifySecretBearingMaterial(this.secretPolicy, {
                fieldCategory: field.category,
                text: field.text,
              }).findings,
        ),
      };
    } catch {
      return { kind: 'classification_failed' };
    }
  }

  private exceedsResultContentLimit(content: string): boolean {
    return this.contentLimit.exceededBy(content);
  }

  private promptInjectionModifiedResult<TResult extends ToolGuardResult>(
    result: InspectedToolGuardResult,
  ): ToolResultGuardDecision<TResult> {
    return {
      decision: 'modify',
      reason: 'prompt_injection_material_removed',
      labels: ['tool_result:prompt_injection'],
      result: result.resultWith<TResult>({
        status: this.partialStatusFor(result.status),
        summary: `${result.summary} Guardrail이 prompt injection marker를 감지해 본문을 제거했습니다.`,
        content: undefined,
      }),
    };
  }

  private sizeCappedResult<TResult extends ToolGuardResult>(
    result: InspectedToolGuardResult,
    content: string,
  ): ToolResultGuardDecision<TResult> {
    return {
      decision: 'modify',
      reason: `tool result가 ${this.contentLimit.maxChars()}자를 초과해 축약했습니다.`,
      labels: ['tool_result:size_cap'],
      result: result.resultWith<TResult>({
        status: this.partialStatusFor(result.status),
        summary: `${result.summary} Guardrail이 긴 결과를 ${this.contentLimit.maxChars()}자로 축약했습니다.`,
        content: this.contentLimit.truncate(content),
      }),
    };
  }

  private secretBearingMaterialModifiedResult<TResult extends ToolGuardResult>(
    result: InspectedToolGuardResult,
    findings: readonly SecretBearingMaterialFinding[],
  ): ToolResultGuardDecision<TResult> {
    const ruleLabels = [
      ...new Set(findings.map(finding => `secret_material:rule:${finding.ruleId}`)),
    ];
    const fieldLabels = [
      ...new Set(findings.map(finding => `secret_material:field:${finding.fieldCategory}`)),
    ];
    return {
      decision: 'modify',
      reason: 'secret_bearing_material_removed',
      labels: [
        'tool_result:secret_bearing_material_removed',
        ...ruleLabels,
        ...fieldLabels,
        `secret_material:count:${findings.length}`,
      ],
      result: result.resultWith<TResult>({
        status: this.partialStatusFor(result.status),
        summary: 'Guardrail이 secret-bearing tool result material을 제거했습니다.',
        content: undefined,
        error: undefined,
      }),
    };
  }

  private secretClassificationFailedResult<TResult extends ToolGuardResult>(): ToolResultGuardDecision<TResult> {
    return {
      decision: 'modify',
      reason: 'secret_material_classification_failed',
      labels: [
        'tool_result:secret_material_classification_failed',
        'secret_material:field:tool_result_content',
        'secret_material:field:tool_result_summary',
        'secret_material:field:tool_result_error',
      ],
      result: {
        toolName: 'tool-result-admission',
        capability: 'local.command',
        status: 'failed',
        summary: 'Guardrail이 분류할 수 없는 tool result material을 제거했습니다.',
        content: undefined,
        error: undefined,
      } as TResult,
    };
  }

  private partialStatusFor(status: string): string {
    return status === 'success' ? 'partial' : status;
  }
}
