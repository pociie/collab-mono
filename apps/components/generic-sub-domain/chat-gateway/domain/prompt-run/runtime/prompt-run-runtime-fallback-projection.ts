import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export class PromptRunRuntimeFallbackProjection {
  static driverUnavailableReason(): string {
    return 'unified runtime driver를 생성하지 못해 legacy model client 경로로 전환합니다.';
  }

  static guardrailTrace(input: {
    readonly runId: string;
    readonly reason: string;
    readonly detail?: unknown;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'running',
      summary: input.reason,
      detail: input.detail,
    };
  }
}
