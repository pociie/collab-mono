export type PromptRunCancellationRequestStep =
  | {
      readonly kind: 'missing_run_id';
    }
  | {
      readonly kind: 'requested';
      readonly runId: string;
    };

export type PromptRunCancellationTargetStep<TOrchestratorRun, TSubAgentRun> =
  | {
      readonly kind: 'unknown_run';
      readonly runId: string;
    }
  | {
      readonly kind: 'targeted';
      readonly runId: string;
      readonly orchestratorRun?: TOrchestratorRun;
      readonly subAgentRun?: TSubAgentRun;
    };

export interface PromptRunCancellationTarget<TOrchestratorRun, TSubAgentRun> {
  readonly runId: string;
  readonly orchestratorRun?: TOrchestratorRun;
  readonly subAgentRun?: TSubAgentRun;
}

export interface PromptRunCancellationRequestInput {
  readonly runId?: string;
}

export class PromptRunCancellationRequest {
  private constructor(private readonly runId: string | undefined) {}

  static from(input: PromptRunCancellationRequestInput): PromptRunCancellationRequest {
    return new PromptRunCancellationRequest(input.runId);
  }

  step(): PromptRunCancellationRequestStep {
    if (!this.runId) {
      return { kind: 'missing_run_id' };
    }

    return {
      kind: 'requested',
      runId: this.runId,
    };
  }

  requestedRunId(): string | undefined {
    const step = this.step();
    return step.kind === 'requested' ? step.runId : undefined;
  }

  target<TOrchestratorRun, TSubAgentRun>(input: {
    readonly orchestratorRun?: TOrchestratorRun;
    readonly subAgentRun?: TSubAgentRun;
  }): PromptRunCancellationTargetStep<TOrchestratorRun, TSubAgentRun> {
    const requested = this.step();
    if (requested.kind === 'missing_run_id') {
      return {
        kind: 'unknown_run',
        runId: '',
      };
    }

    if (!input.orchestratorRun && !input.subAgentRun) {
      return {
        kind: 'unknown_run',
        runId: requested.runId,
      };
    }

    return {
      kind: 'targeted',
      runId: requested.runId,
      orchestratorRun: input.orchestratorRun,
      subAgentRun: input.subAgentRun,
    };
  }

  cancellationTarget<TOrchestratorRun, TSubAgentRun>(input: {
    readonly orchestratorRun?: TOrchestratorRun;
    readonly subAgentRun?: TSubAgentRun;
  }): PromptRunCancellationTarget<TOrchestratorRun, TSubAgentRun> | undefined {
    const step = this.target(input);
    return step.kind === 'targeted'
      ? {
          runId: step.runId,
          orchestratorRun: step.orchestratorRun,
          subAgentRun: step.subAgentRun,
        }
      : undefined;
  }
}
