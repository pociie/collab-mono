import {
  PromptRunStart,
  type PromptOrchestratorRunDraft,
  type PromptRunTraceIntent,
  type PromptSubAgentRunDraft,
} from './prompt-run-start.js';
import type {
  PromptRunLifecycleStatus,
} from './prompt-run-lifecycle.js';
import {
  PromptRunTransition,
  type PromptRunTransitionResult,
} from './prompt-run-transition.js';
import {
  PromptRunFailureSettlement,
  type PromptRunFailureOrchestratorPatch,
  type PromptRunFailureSubAgentPatch,
} from './prompt-run-failure-settlement.js';
import {
  PromptRunCancellation,
  type PromptRunCancellableOrchestratorRun,
  type PromptRunCancellableSubAgentRun,
  type PromptRunCancellationTransitions,
} from './prompt-run-cancellation.js';
import {
  PromptRunStatusView,
} from '../reply/prompt-run-status-view.js';
import type {
  PromptRunSnapshot,
} from '../snapshot/prompt-run-snapshot.js';
import {
  PromptRunSubAgentRunSelection,
} from '../snapshot/prompt-run-snapshot.js';
import {
  PromptRunRuntimeStreamProjection,
  type PromptRunRuntimeDriverEvent,
  type PromptRunRuntimeStreamStep,
  type PromptRunUnifiedRuntimeStreamEvent,
  type PromptRunWorkflowAIStreamEvent,
  type PromptRunWorkflowAIStreamStep,
  type PromptRunWorkflowTraceEvent,
} from '../runtime/prompt-run-runtime-stream-projection.js';

type PromptRunPatch<TRun> = {
  readonly [TKey in keyof TRun]?: TRun[TKey];
} & {
  readonly status?: PromptRunLifecycleStatus;
};

type PromptRunOrchestratorShape = {
  readonly id: string;
  readonly status: PromptRunLifecycleStatus;
  readonly finalAnswer?: string;
};

type PromptRunSubAgentShape<TOutput = unknown> = {
  readonly id: string;
  readonly status: PromptRunLifecycleStatus;
  readonly output?: TOutput;
};

export interface PromptRunOpenInstructionInput<TTaskRef = unknown, TContextRef = unknown> {
  readonly runId: string;
  readonly requestRefId: string;
  readonly taskRef?: TTaskRef;
  readonly instruction: string;
  readonly contextRefs?: readonly TContextRef[];
  readonly now: number;
}

export interface PromptRunDelegateSubAgentInput<TContextRef = unknown> {
  readonly runId: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly contextRefs?: readonly TContextRef[];
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId?: string;
  readonly now: number;
}

export interface PromptRunInstructionChangeSet<TOrchestratorRun> {
  readonly orchestratorRun: TOrchestratorRun;
  readonly traces: readonly PromptRunTraceIntent[];
}

export interface PromptRunDelegationChangeSet<TSubAgentRun> {
  readonly subAgentRun: TSubAgentRun;
  readonly orchestratorSubAgentRunIds: readonly string[];
  readonly traces: readonly PromptRunTraceIntent[];
}

export interface PromptRunFailureChangeSet<TPatch> {
  readonly patch: TPatch;
  readonly traces: readonly PromptRunTraceIntent[];
}

export interface PromptRunCancellationInput<
  TOrchestratorRun extends PromptRunCancellableOrchestratorRun,
  TSubAgentRun extends PromptRunCancellableSubAgentRun,
  TOutput = { kind: 'error'; summary: string },
> {
  readonly orchestratorRun?: TOrchestratorRun;
  readonly subAgentRun?: TSubAgentRun;
  readonly childSubAgentRuns?: readonly (TSubAgentRun | undefined)[];
  readonly parentOrchestratorRun?: TOrchestratorRun;
  readonly cancelledAt: number;
  readonly message?: string;
  readonly subAgentOutput?: TOutput;
}

export class PromptRun {
  private constructor(
    private readonly orchestratorRunId?: string,
    private readonly rehydratedSnapshot?: PromptRunSnapshot,
  ) {}

  static openInstruction<TTaskRef, TContextRef>(
    input: PromptRunOpenInstructionInput<TTaskRef, TContextRef>,
  ): PromptRunInstructionChangeSet<PromptOrchestratorRunDraft<TTaskRef, TContextRef>> {
    const start = PromptRunStart.receiveInstruction(input);
    return {
      orchestratorRun: start.run,
      traces: start.traces,
    };
  }

  static fromOrchestrator(orchestratorRunId: string): PromptRun {
    return new PromptRun(orchestratorRunId);
  }

  static rehydrate(snapshot: PromptRunSnapshot): PromptRun {
    return new PromptRun(snapshot.orchestratorRun.id, {
      orchestratorRun: { ...snapshot.orchestratorRun },
      subAgentRuns: snapshot.subAgentRuns.map(run => ({ ...run })),
    });
  }

  delegateSubAgent<TContextRef>(input: PromptRunDelegateSubAgentInput<TContextRef> & {
    readonly existingSubAgentRunIds: readonly string[];
  }): PromptRunDelegationChangeSet<PromptSubAgentRunDraft<TContextRef>> {
    const start = PromptRunStart.delegateSubAgent({
      ...input,
      orchestratorRunId: this.requiredOrchestratorRunId(),
    });
    return {
      subAgentRun: start.run,
      orchestratorSubAgentRunIds: start.orchestratorSubAgentRunIds,
      traces: start.traces,
    };
  }

  transitionOrchestrator<TRun extends PromptRunOrchestratorShape>(
    current: TRun,
    patch: PromptRunPatch<TRun>,
  ): PromptRunTransitionResult<TRun> {
    this.assertRunBelongsToPromptRun(current.id);
    return PromptRunTransition.updateOrchestrator(current, patch);
  }

  statusView<TSnapshot extends object>(snapshot: TSnapshot): PromptRunStatusView<TSnapshot> {
    return PromptRunStatusView.from(snapshot);
  }

  streamState(): PromptRunStreamState {
    return PromptRunStreamState.forRun(this.requiredOrchestratorRunId());
  }

  snapshot(): PromptRunSnapshot {
    const snapshot = this.requiredSnapshot();
    return {
      orchestratorRun: { ...snapshot.orchestratorRun },
      subAgentRuns: snapshot.subAgentRuns.map(run => ({ ...run })),
    };
  }

  subAgentRunSelection(): PromptRunSubAgentRunSelection {
    return PromptRunSubAgentRunSelection.from(this.requiredSnapshot().subAgentRuns);
  }

  transitionSubAgent<TRun extends PromptRunSubAgentShape<TOutput>, TOutput = TRun['output']>(
    current: TRun,
    patch: PromptRunPatch<TRun>,
  ): PromptRunTransitionResult<TRun, TOutput> {
    return PromptRunTransition.updateSubAgent(current, patch);
  }

  failOrchestrator(input: {
    readonly runId: string;
    readonly message: string;
    readonly completedAt: number;
  }): PromptRunFailureChangeSet<PromptRunFailureOrchestratorPatch> {
    this.assertRunBelongsToPromptRun(input.runId);
    const failure = PromptRunFailureSettlement.from({
      ...input,
      runKind: 'orchestrator',
    });
    return {
      patch: failure.orchestratorPatch(),
      traces: [failure.failedTrace()],
    };
  }

  failSubAgent(input: {
    readonly runId: string;
    readonly message: string;
    readonly completedAt: number;
  }): PromptRunFailureChangeSet<PromptRunFailureSubAgentPatch> {
    const failure = PromptRunFailureSettlement.from({
      ...input,
      runKind: 'sub_agent',
    });
    return {
      patch: failure.subAgentPatch(),
      traces: [failure.failedTrace()],
    };
  }

  cancel<
    TOrchestratorRun extends PromptRunCancellableOrchestratorRun,
    TSubAgentRun extends PromptRunCancellableSubAgentRun,
    TOutput = { kind: 'error'; summary: string },
  >(
    input: PromptRunCancellationInput<TOrchestratorRun, TSubAgentRun, TOutput>,
  ): PromptRunCancellationTransitions<TOrchestratorRun, TSubAgentRun, TOutput> {
    return PromptRunCancellation.from(input).transitions();
  }

  private assertRunBelongsToPromptRun(runId: string): void {
    const orchestratorRunId = this.requiredOrchestratorRunId();
    if (runId !== orchestratorRunId) {
      throw new Error('Prompt run transition received a different orchestrator run id.');
    }
  }

  private requiredOrchestratorRunId(): string {
    if (!this.orchestratorRunId) {
      throw new Error('Prompt run requires an orchestrator run id.');
    }
    return this.orchestratorRunId;
  }

  private requiredSnapshot(): PromptRunSnapshot {
    if (!this.rehydratedSnapshot) {
      throw new Error('Prompt run requires a rehydrated snapshot.');
    }
    return this.rehydratedSnapshot;
  }
}

export class PromptRunStreamState {
  private constructor(private readonly runId: string) {}

  static forRun(runId: string): PromptRunStreamState {
    return new PromptRunStreamState(runId);
  }

  modelStartedTrace(summary: string): PromptRunTraceIntent {
    return PromptRunRuntimeStreamProjection.modelStartedTrace({
      runId: this.runId,
      summary,
    });
  }

  reasoningDeltaTrace(text: string): PromptRunTraceIntent {
    return PromptRunRuntimeStreamProjection.reasoningDeltaTrace({
      runId: this.runId,
      text,
    });
  }

  workflowTraceEvent(event: PromptRunWorkflowTraceEvent): PromptRunTraceIntent {
    return PromptRunRuntimeStreamProjection.workflowTraceEvent({
      runId: this.runId,
      event,
    });
  }

  runtimeDriverEvent(event: PromptRunRuntimeDriverEvent): PromptRunTraceIntent {
    return PromptRunRuntimeStreamProjection.runtimeDriverEvent({
      runId: this.runId,
      event,
    });
  }

  unifiedRuntimeStreamStep(event: PromptRunUnifiedRuntimeStreamEvent): PromptRunRuntimeStreamStep {
    return PromptRunRuntimeStreamProjection.unifiedRuntimeStreamStep({
      runId: this.runId,
      event,
    });
  }

  workflowAIStreamStep(
    event: PromptRunWorkflowAIStreamEvent,
    options?: {
      readonly projectTraceEvents?: boolean;
    },
  ): PromptRunWorkflowAIStreamStep {
    return PromptRunRuntimeStreamProjection.workflowAIStreamStep({
      runId: this.runId,
      event,
      projectTraceEvents: options?.projectTraceEvents,
    });
  }
}
