import type {
  PreExecutionInterruptionSnapshot,
} from '../pre-execution/pre-execution-interruption.js';
import type {
  PromptRunContextSufficiencyVerdict,
  PromptRunContextSufficiencyTraceStep,
} from '../projection/prompt-run-manifest-projection.js';
import {
  PromptRunManifestProjection,
} from '../projection/prompt-run-manifest-projection.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  PromptRunRuntimePreparationInput,
  PromptRunRuntimePreparationProjectionSnapshot,
} from './prompt-run-runtime-preparation-projection.js';
import {
  PromptRunRuntimePreparationProjection,
} from './prompt-run-runtime-preparation-projection.js';

export interface PromptRunRuntimePreparationSettlementManifest<TLoadedContext = unknown> {
  readonly id: string;
  readonly loadedContext?: readonly TLoadedContext[];
}

export interface PromptRunRuntimePreparationSettlementInput<
  TManifest extends PromptRunRuntimePreparationSettlementManifest = PromptRunRuntimePreparationSettlementManifest,
> {
  readonly runId: PromptRunRuntimePreparationInput['runId'];
  readonly runKind: PromptRunRuntimePreparationInput['runKind'];
  readonly traceItems: PromptRunRuntimePreparationInput['traceItems'];
  readonly manifest: TManifest;
  readonly handoffPackage?: PromptRunRuntimePreparationInput['handoffPackage'];
  readonly inspection: PromptRunRuntimePreparationInput['inspection'];
  readonly confidence: PromptRunRuntimePreparationInput['confidence'];
  readonly lowConfidenceAction?: PromptRunRuntimePreparationInput['lowConfidenceAction'];
  readonly blockingGuardrail?: PromptRunRuntimePreparationInput['blockingGuardrail'];
}

type LoadedContextOf<TManifest> =
  TManifest extends { readonly loadedContext?: readonly (infer TLoadedContext)[] }
    ? TLoadedContext
    : unknown;

export interface PromptRunRuntimePreparationReviewRequest<
  TLoadedContext = unknown,
  TInspection = unknown,
  TIntent = unknown,
> {
  readonly userRequest: string;
  readonly agentRole: 'sub_agent';
  readonly intent?: TIntent;
  readonly loadedContext: readonly TLoadedContext[];
  readonly inspection: TInspection;
}

export type PromptRunRuntimePreparationReviewStep<
  TLoadedContext = unknown,
  TInspection = unknown,
  TIntent = unknown,
> =
  | {
      readonly kind: 'not_required';
    }
  | {
      readonly kind: 'required';
      readonly review: PromptRunRuntimePreparationReviewRequest<TLoadedContext, TInspection, TIntent>;
    };

export interface PromptRunHandoffReloadLoadedCommand {
  readonly workspacePath?: string;
  readonly requestIds: readonly string[];
  readonly loadedByRunId: string;
  readonly resultingHandoffPackageId?: string;
}

export type PromptRunHandoffReloadLoad =
  | {
      readonly kind: 'none';
    }
  | {
      readonly kind: 'loaded';
      readonly command: PromptRunHandoffReloadLoadedCommand;
    };

export type RuntimePreparationInterruptionStep =
  | {
      readonly kind: 'interrupted_before_context_review';
    }
  | {
      readonly kind: 'context_review_allowed';
    };

export interface RuntimePreparationInterruptionProjection {
  readonly interruptsBeforeContextSufficiencyReview: boolean;
}

export class RuntimePreparationInterruptionState {
  private constructor(private readonly interruptedBeforeReview: boolean) {}

  static fromProjection(
    projection: RuntimePreparationInterruptionProjection,
  ): RuntimePreparationInterruptionState {
    return new RuntimePreparationInterruptionState(projection.interruptsBeforeContextSufficiencyReview);
  }

  allowsContextSufficiencyReview(): boolean {
    return !this.interruptedBeforeReview;
  }

  interruptedBeforeContextSufficiencyReview(): boolean {
    return this.interruptedBeforeReview;
  }

  step(): RuntimePreparationInterruptionStep {
    return this.interruptedBeforeReview
      ? { kind: 'interrupted_before_context_review' }
      : { kind: 'context_review_allowed' };
  }
}

export type RuntimePreparationContextReviewStep =
  | {
      readonly kind: 'review_required';
    }
  | {
      readonly kind: 'review_not_required';
    };

export interface RuntimePreparationContextReviewProjection {
  readonly requiresContextSufficiencyReview: boolean;
}

export class RuntimePreparationContextReviewState {
  private constructor(private readonly requiresReview: boolean) {}

  static fromProjection(
    projection: RuntimePreparationContextReviewProjection,
  ): RuntimePreparationContextReviewState {
    return new RuntimePreparationContextReviewState(projection.requiresContextSufficiencyReview);
  }

  step(): RuntimePreparationContextReviewStep {
    return this.requiresReview
      ? { kind: 'review_required' }
      : { kind: 'review_not_required' };
  }
}

export type RuntimePreparationPreExecutionBlockStep =
  | {
      readonly kind: 'present';
      readonly block: PreExecutionInterruptionSnapshot;
    }
  | {
      readonly kind: 'absent';
    };

export class PromptRunRuntimePreparationSettlement<
  TManifest extends PromptRunRuntimePreparationSettlementManifest = PromptRunRuntimePreparationSettlementManifest,
> {
  private constructor(
    private readonly input: {
      readonly runId: string;
      readonly runKind: PromptRunTraceIntent['runKind'];
      readonly manifest: TManifest;
      readonly projection: PromptRunRuntimePreparationProjectionSnapshot;
    },
  ) {}

  static from<TManifest extends PromptRunRuntimePreparationSettlementManifest>(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly manifest: TManifest;
    readonly projection: PromptRunRuntimePreparationProjectionSnapshot;
  }): PromptRunRuntimePreparationSettlement<TManifest> {
    return new PromptRunRuntimePreparationSettlement(input);
  }

  static fromRuntimePreparation<TManifest extends PromptRunRuntimePreparationSettlementManifest>(
    input: PromptRunRuntimePreparationSettlementInput<TManifest>,
  ): PromptRunRuntimePreparationSettlement<TManifest> {
    return PromptRunRuntimePreparationSettlement.from({
      runId: input.runId,
      runKind: input.runKind,
      manifest: input.manifest,
      projection: PromptRunRuntimePreparationProjection.from(input),
    });
  }

  manifestSnapshot(): TManifest {
    return this.input.manifest;
  }

  manifestPatch(): { readonly manifestSnapshotId: string } {
    return { manifestSnapshotId: this.input.projection.manifestId };
  }

  traces(): readonly PromptRunTraceIntent[] {
    return [
      ...this.input.projection.runtimePreparationTraces,
      ...(
        this.input.projection.immediateInterruptionTrace
          ? [this.input.projection.immediateInterruptionTrace]
          : []
      ),
    ];
  }

  loadedHandoffReloadRequestIds(): readonly string[] {
    return this.input.projection.loadedHandoffReloadRequestIds;
  }

  resultingHandoffPackageId(): string | undefined {
    return this.input.projection.resultingHandoffPackageId;
  }

  handoffReloadLoad(input: {
    readonly workspacePath?: string;
  } = {}): PromptRunHandoffReloadLoad {
    const requestIds = this.loadedHandoffReloadRequestIds();
    if (!requestIds.length) return { kind: 'none' };
    return {
      kind: 'loaded',
      command: {
        workspacePath: input.workspacePath,
        requestIds,
        loadedByRunId: this.input.runId,
        resultingHandoffPackageId: this.resultingHandoffPackageId(),
      },
    };
  }

  handoffReloadLoadedCommand(input: {
    readonly workspacePath?: string;
  } = {}): PromptRunHandoffReloadLoadedCommand | undefined {
    const load = this.handoffReloadLoad(input);
    return load.kind === 'loaded' ? load.command : undefined;
  }

  preExecutionBlock(): PreExecutionInterruptionSnapshot | undefined {
    const step = this.preExecutionBlockStep();
    return step.kind === 'present' ? step.block : undefined;
  }

  preExecutionBlockStep(): RuntimePreparationPreExecutionBlockStep {
    return this.input.projection.preExecutionBlock
      ? {
          kind: 'present',
          block: this.input.projection.preExecutionBlock,
        }
      : {
          kind: 'absent',
        };
  }

  interruptionState(): RuntimePreparationInterruptionState {
    return RuntimePreparationInterruptionState.fromProjection(this.input.projection);
  }

  contextReviewState(): RuntimePreparationContextReviewState {
    return RuntimePreparationContextReviewState.fromProjection(this.input.projection);
  }

  contextSufficiencyReview<TInspection, TIntent>(input: {
    readonly userRequest?: string;
    readonly fallbackUserRequest: string;
    readonly intent?: TIntent;
    readonly inspection: TInspection;
  }): PromptRunRuntimePreparationReviewStep<LoadedContextOf<TManifest>, TInspection, TIntent> {
    if (this.contextReviewState().step().kind !== 'review_required') return { kind: 'not_required' };
    return {
      kind: 'required',
      review: {
        userRequest: input.userRequest ?? input.fallbackUserRequest,
        agentRole: 'sub_agent',
        intent: input.intent,
        loadedContext: (this.input.manifest.loadedContext ?? []) as readonly LoadedContextOf<TManifest>[],
        inspection: input.inspection,
      },
    };
  }

  contextSufficiencyReviewRequest<TInspection, TIntent>(input: {
    readonly userRequest?: string;
    readonly fallbackUserRequest: string;
    readonly intent?: TIntent;
    readonly inspection: TInspection;
  }): PromptRunRuntimePreparationReviewRequest<LoadedContextOf<TManifest>, TInspection, TIntent> | undefined {
    const step = this.contextSufficiencyReview(input);
    return step.kind === 'required' ? step.review : undefined;
  }

  contextSufficiencyTraceStep(
    verdict: PromptRunContextSufficiencyVerdict,
  ): PromptRunContextSufficiencyTraceStep {
    return PromptRunManifestProjection.contextSufficiencyTraceStep({
      runId: this.input.runId,
      runKind: this.input.runKind,
      verdict,
    });
  }

  contextSufficiencyTrace(
    verdict: PromptRunContextSufficiencyVerdict,
  ): PromptRunTraceIntent | undefined {
    const step = this.contextSufficiencyTraceStep(verdict);
    return step.kind === 'emit' ? step.trace : undefined;
  }
}
