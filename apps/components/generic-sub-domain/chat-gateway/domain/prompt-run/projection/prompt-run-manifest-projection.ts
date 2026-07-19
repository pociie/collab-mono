import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunRuntimePreparationTraceItem {
  readonly kind: PromptRunTraceIntent['type'];
  readonly status?: PromptRunTraceIntent['status'];
  readonly summary: string;
  readonly detail?: unknown;
}

export interface PromptRunContextSufficiencyVerdict {
  readonly status: 'sufficient' | 'insufficient';
  readonly missingContextCandidates: readonly string[];
  readonly rationale: string;
  readonly reviewed: boolean;
}

export type PromptRunContextSufficiencyTraceStep =
  | {
      readonly kind: 'emit';
      readonly trace: PromptRunTraceIntent;
    }
  | {
      readonly kind: 'skip';
      readonly reason: 'not_reviewed';
    };

export class PromptRunManifestProjection {
  static runtimePreparationTraces(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly items: readonly PromptRunRuntimePreparationTraceItem[];
  }): readonly PromptRunTraceIntent[] {
    return input.items.map(item => ({
      runId: input.runId,
      runKind: input.runKind,
      type: item.kind,
      status: item.status,
      summary: item.summary,
      detail: item.detail,
    }));
  }

  static guardrailTrace(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly summary: string;
    readonly detail: unknown;
    readonly approvalRequired?: boolean;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: input.runKind,
      type: 'guardrail',
      status: input.approvalRequired ? 'running' : 'failed',
      summary: input.summary,
      detail: input.detail,
    };
  }

  static contextSufficiencyTraceStep(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly verdict: PromptRunContextSufficiencyVerdict;
  }): PromptRunContextSufficiencyTraceStep {
    const { verdict } = input;
    if (!verdict.reviewed) {
      return {
        kind: 'skip',
        reason: 'not_reviewed',
      };
    }
    return {
      kind: 'emit',
      trace: {
        runId: input.runId,
        runKind: input.runKind,
        type: 'context_sufficiency',
        status: verdict.status === 'insufficient' ? 'failed' : 'success',
        summary: verdict.status === 'insufficient'
          ? `컨텍스트 부족 후보 ${verdict.missingContextCandidates.length}개: ${verdict.rationale}`.slice(0, 200)
          : `컨텍스트 충분(LLM 확인): ${verdict.rationale}`.slice(0, 200),
        detail: verdict,
      },
    };
  }
}
