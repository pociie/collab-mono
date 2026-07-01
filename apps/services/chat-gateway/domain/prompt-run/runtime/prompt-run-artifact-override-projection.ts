import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  RuntimeArtifactOverrideDiagnostic,
} from './runtime-artifact-overlay.js';

export interface PromptRunRuntimeArtifactBundleRef {
  readonly source?: string;
  readonly scope?: unknown;
  readonly generatedAt?: unknown;
}

export type PromptRunArtifactOverrideTraceStep =
  | {
      readonly kind: 'emit';
      readonly trace: PromptRunTraceIntent;
    }
  | {
      readonly kind: 'skip';
      readonly reason: 'no_diagnostics';
    };

export class PromptRunArtifactOverrideProjection {
  static guardrailTraceStep(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly overrideSource: string;
    readonly artifactBundle?: PromptRunRuntimeArtifactBundleRef;
    readonly diagnostics: readonly RuntimeArtifactOverrideDiagnostic[];
  }): PromptRunArtifactOverrideTraceStep {
    if (input.diagnostics.length === 0) {
      return {
        kind: 'skip',
        reason: 'no_diagnostics',
      };
    }
    return {
      kind: 'emit',
      trace: {
        runId: input.runId,
        runKind: input.runKind,
        type: 'guardrail',
        status: 'running',
        summary: `compiled artifact가 team settings와 다른 agent ${input.diagnostics.length}개를 우선 적용했습니다.`,
        detail: {
          overrideSource: input.overrideSource,
          source: input.artifactBundle?.source,
          scope: input.artifactBundle?.scope,
          generatedAt: input.artifactBundle?.generatedAt,
          mismatches: input.diagnostics,
        },
      },
    };
  }
}
