import type {
  PreExecutionInterruptionSnapshot,
} from '../pre-execution/pre-execution-interruption.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  PromptRunConfidenceGateReport,
  PromptRunGuardrailBlock,
  PromptRunLowConfidenceAction,
  PromptRunPreExecutionBlockStep,
} from '../pre-execution/prompt-run-pre-execution-block.js';
import {
  PromptRunPreExecutionBlock,
} from '../pre-execution/prompt-run-pre-execution-block.js';
import type {
  PromptRunRuntimePreparationTraceItem,
} from '../projection/prompt-run-manifest-projection.js';
import {
  PromptRunManifestProjection,
} from '../projection/prompt-run-manifest-projection.js';

export interface PromptRunRuntimePreparationManifest {
  readonly id: string;
  readonly handoffPackage?: unknown;
}

export interface PromptRunRuntimePreparationHandoffPackage {
  readonly id?: string;
  readonly reloadPlan?: {
    readonly requestIds?: readonly string[];
  };
}

export interface PromptRunRuntimePreparationInput {
  readonly runId: string;
  readonly runKind: PromptRunTraceIntent['runKind'];
  readonly traceItems: readonly PromptRunRuntimePreparationTraceItem[];
  readonly manifest: PromptRunRuntimePreparationManifest;
  readonly handoffPackage?: PromptRunRuntimePreparationHandoffPackage;
  readonly inspection: {
    readonly status: string;
  };
  readonly confidence: PromptRunConfidenceGateReport;
  readonly lowConfidenceAction?: PromptRunLowConfidenceAction;
  readonly blockingGuardrail?: PromptRunGuardrailBlock;
}

export interface PromptRunRuntimePreparationProjectionSnapshot {
  readonly manifestId: string;
  readonly runtimePreparationTraces: readonly PromptRunTraceIntent[];
  readonly loadedHandoffReloadRequestIds: readonly string[];
  readonly resultingHandoffPackageId?: string;
  readonly preExecutionBlock?: PreExecutionInterruptionSnapshot;
  readonly immediateInterruptionTrace?: PromptRunTraceIntent;
  readonly interruptsBeforeContextSufficiencyReview: boolean;
  readonly requiresContextSufficiencyReview: boolean;
}

export class PromptRunRuntimePreparationProjection {
  static from(
    input: PromptRunRuntimePreparationInput,
  ): PromptRunRuntimePreparationProjectionSnapshot {
    if (!input.blockingGuardrail) {
      const confidenceBlockStep = PromptRunPreExecutionBlock.lowConfidenceStep({
        confidence: input.confidence,
        lowConfidenceAction: input.lowConfidenceAction,
      });
      if (confidenceBlockStep.kind === 'block') {
        const { block } = confidenceBlockStep;
        return {
          manifestId: input.manifest.id,
          runtimePreparationTraces: runtimePreparationTraces(input),
          loadedHandoffReloadRequestIds: loadedHandoffReloadRequestIds(input),
          resultingHandoffPackageId: input.handoffPackage?.id,
          preExecutionBlock: block,
          immediateInterruptionTrace: PromptRunManifestProjection.guardrailTrace({
            runId: input.runId,
            runKind: input.runKind,
            summary: block.summary,
            detail: block.detail,
            approvalRequired: block.kind === 'request_approval',
          }),
          interruptsBeforeContextSufficiencyReview: true,
          requiresContextSufficiencyReview: false,
        };
      }
    }

    return {
      manifestId: input.manifest.id,
      runtimePreparationTraces: runtimePreparationTraces(input),
      loadedHandoffReloadRequestIds: loadedHandoffReloadRequestIds(input),
      resultingHandoffPackageId: input.handoffPackage?.id,
      preExecutionBlock: blockFromStep(PromptRunPreExecutionBlock.guardrailStep({
        guardrail: input.blockingGuardrail,
        handoffPackage: input.manifest.handoffPackage,
      })),
      interruptsBeforeContextSufficiencyReview: false,
      requiresContextSufficiencyReview: input.inspection.status !== 'sufficient',
    };
  }
}

function blockFromStep(
  step: PromptRunPreExecutionBlockStep,
): PreExecutionInterruptionSnapshot | undefined {
  return step.kind === 'block' ? step.block : undefined;
}

function runtimePreparationTraces(
  input: PromptRunRuntimePreparationInput,
): readonly PromptRunTraceIntent[] {
  return PromptRunManifestProjection.runtimePreparationTraces({
    runId: input.runId,
    runKind: input.runKind,
    items: input.traceItems,
  });
}

function loadedHandoffReloadRequestIds(
  input: PromptRunRuntimePreparationInput,
): readonly string[] {
  return input.handoffPackage?.reloadPlan?.requestIds ?? [];
}
