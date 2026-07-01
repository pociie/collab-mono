import type {
  PromptRunLifecycleStatus,
} from './prompt-run-lifecycle.js';

export const PROMPT_RUN_USER_CANCELLATION_MESSAGE = '사용자가 작업을 중단했습니다.';

export interface PromptRunCancellableOrchestratorRun {
  readonly id: string;
  readonly requestRefId: string;
  readonly status: PromptRunLifecycleStatus;
  readonly subAgentRunIds: readonly string[];
}

export interface PromptRunCancellableSubAgentRun {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly status: PromptRunLifecycleStatus;
}

export interface PromptRunOrchestratorCancellationPatch {
  readonly status: 'cancelled';
  readonly completedAt: number;
  readonly finalAnswer: string;
}

export interface PromptRunSubAgentCancellationPatch<TOutput = unknown> {
  readonly status: 'cancelled';
  readonly completedAt: number;
  readonly output: TOutput;
}

export interface PromptRunOrchestratorCancellation<TRun> {
  readonly run: TRun;
  readonly patch: PromptRunOrchestratorCancellationPatch;
}

export interface PromptRunSubAgentCancellation<TRun, TOutput = unknown> {
  readonly run: TRun;
  readonly patch: PromptRunSubAgentCancellationPatch<TOutput>;
}

export type PromptRunCancellationReplyError =
  | {
      readonly kind: 'none';
    }
  | {
      readonly kind: 'requested';
      readonly requestRefId: string;
    };

export class PromptRunCancellationReply {
  private constructor(private readonly replyError: PromptRunCancellationReplyError) {}

  static from(replyError: PromptRunCancellationReplyError): PromptRunCancellationReply {
    return new PromptRunCancellationReply(replyError);
  }

  requestRefId(): string | undefined {
    return this.replyError.kind === 'requested'
      ? this.replyError.requestRefId
      : undefined;
  }
}

export interface PromptRunCancellationTransitions<
  TOrchestratorRun,
  TSubAgentRun,
  TOutput = unknown,
> {
  readonly orchestrators: readonly PromptRunOrchestratorCancellation<TOrchestratorRun>[];
  readonly subAgents: readonly PromptRunSubAgentCancellation<TSubAgentRun, TOutput>[];
  readonly replyError: PromptRunCancellationReplyError;
}

export class PromptRunCancellation<
  TOrchestratorRun extends PromptRunCancellableOrchestratorRun,
  TSubAgentRun extends PromptRunCancellableSubAgentRun,
  TOutput = { kind: 'error'; summary: string },
> {
  private constructor(
    private readonly input: {
      readonly orchestratorRun?: TOrchestratorRun;
      readonly subAgentRun?: TSubAgentRun;
      readonly childSubAgentRuns?: readonly (TSubAgentRun | undefined)[];
      readonly parentOrchestratorRun?: TOrchestratorRun;
      readonly cancelledAt: number;
      readonly message?: string;
      readonly subAgentOutput?: TOutput;
    },
  ) {}

  static from<
    TOrchestratorRun extends PromptRunCancellableOrchestratorRun,
    TSubAgentRun extends PromptRunCancellableSubAgentRun,
    TOutput = { kind: 'error'; summary: string },
  >(input: {
    readonly orchestratorRun?: TOrchestratorRun;
    readonly subAgentRun?: TSubAgentRun;
    readonly childSubAgentRuns?: readonly (TSubAgentRun | undefined)[];
    readonly parentOrchestratorRun?: TOrchestratorRun;
    readonly cancelledAt: number;
    readonly message?: string;
    readonly subAgentOutput?: TOutput;
  }): PromptRunCancellation<TOrchestratorRun, TSubAgentRun, TOutput> {
    return new PromptRunCancellation(input);
  }

  transitions(): PromptRunCancellationTransitions<TOrchestratorRun, TSubAgentRun, TOutput> {
    const orchestrators: PromptRunOrchestratorCancellation<TOrchestratorRun>[] = [];
    const subAgents: PromptRunSubAgentCancellation<TSubAgentRun, TOutput>[] = [];
    let replyErrorRequestRefId: string | undefined;

    if (this.input.orchestratorRun) {
      orchestrators.push(this.orchestratorCancellation(this.input.orchestratorRun));
      replyErrorRequestRefId = this.input.orchestratorRun.requestRefId;

      for (const subAgentRun of this.input.childSubAgentRuns ?? []) {
        if (!subAgentRun || this.isCompletedOrFailed(subAgentRun)) continue;
        subAgents.push(this.subAgentCancellation(subAgentRun));
      }
    }

    if (this.input.subAgentRun) {
      subAgents.push(this.subAgentCancellation(this.input.subAgentRun));

      const parent = this.input.parentOrchestratorRun;
      if (parent && !this.isCompletedOrFailed(parent)) {
        orchestrators.push(this.orchestratorCancellation(parent));
        replyErrorRequestRefId = parent.requestRefId;
      }
    }

    return {
      orchestrators,
      subAgents,
      replyError: replyErrorRequestRefId
        ? { kind: 'requested', requestRefId: replyErrorRequestRefId }
        : { kind: 'none' },
    };
  }

  private orchestratorCancellation(
    run: TOrchestratorRun,
  ): PromptRunOrchestratorCancellation<TOrchestratorRun> {
    return {
      run,
      patch: {
        status: 'cancelled',
        completedAt: this.input.cancelledAt,
        finalAnswer: this.message(),
      },
    };
  }

  private subAgentCancellation(
    run: TSubAgentRun,
  ): PromptRunSubAgentCancellation<TSubAgentRun, TOutput> {
    return {
      run,
      patch: {
        status: 'cancelled',
        completedAt: this.input.cancelledAt,
        output: this.subAgentOutput(),
      },
    };
  }

  private subAgentOutput(): TOutput {
    return this.input.subAgentOutput ?? ({
      kind: 'error',
      summary: this.message(),
    } as TOutput);
  }

  private message(): string {
    return this.input.message ?? PROMPT_RUN_USER_CANCELLATION_MESSAGE;
  }

  private isCompletedOrFailed(run: {
    readonly status: PromptRunLifecycleStatus;
  }): boolean {
    return run.status === 'completed' || run.status === 'failed';
  }
}
