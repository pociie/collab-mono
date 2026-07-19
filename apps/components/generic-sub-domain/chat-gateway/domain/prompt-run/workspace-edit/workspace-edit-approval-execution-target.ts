export type WorkspaceEditApprovalExecutionTargetStep<TOrchestratorRun, TSubAgentRun> =
  | {
      readonly kind: 'missing';
      readonly orchestratorRun?: TOrchestratorRun;
      readonly subAgentRun?: TSubAgentRun;
    }
  | {
      readonly kind: 'ready';
      readonly orchestratorRun: TOrchestratorRun;
      readonly subAgentRun: TSubAgentRun;
    };

export interface WorkspaceEditApprovalPartialExecutionTarget<TOrchestratorRun, TSubAgentRun> {
  readonly orchestratorRun?: TOrchestratorRun;
  readonly subAgentRun?: TSubAgentRun;
}

export interface WorkspaceEditApprovalReadyExecutionTarget<TOrchestratorRun, TSubAgentRun> {
  readonly orchestratorRun: TOrchestratorRun;
  readonly subAgentRun: TSubAgentRun;
}

export class WorkspaceEditApprovalExecutionTarget<TOrchestratorRun, TSubAgentRun> {
  private constructor(
    private readonly orchestratorRun: TOrchestratorRun | undefined,
    private readonly subAgentRun: TSubAgentRun | undefined,
  ) {}

  static from<TOrchestratorRun, TSubAgentRun>(input: {
    readonly orchestratorRun?: TOrchestratorRun;
    readonly subAgentRun?: TSubAgentRun;
  }): WorkspaceEditApprovalExecutionTarget<TOrchestratorRun, TSubAgentRun> {
    return new WorkspaceEditApprovalExecutionTarget(input.orchestratorRun, input.subAgentRun);
  }

  step(): WorkspaceEditApprovalExecutionTargetStep<TOrchestratorRun, TSubAgentRun> {
    if (!this.orchestratorRun || !this.subAgentRun) {
      return {
        kind: 'missing',
        orchestratorRun: this.orchestratorRun,
        subAgentRun: this.subAgentRun,
      };
    }

    return {
      kind: 'ready',
      orchestratorRun: this.orchestratorRun,
      subAgentRun: this.subAgentRun,
    };
  }

  partialTarget(): WorkspaceEditApprovalPartialExecutionTarget<TOrchestratorRun, TSubAgentRun> {
    return {
      orchestratorRun: this.orchestratorRun,
      subAgentRun: this.subAgentRun,
    };
  }

  readyTarget(): WorkspaceEditApprovalReadyExecutionTarget<TOrchestratorRun, TSubAgentRun> | undefined {
    const step = this.step();
    return step.kind === 'ready'
      ? {
          orchestratorRun: step.orchestratorRun,
          subAgentRun: step.subAgentRun,
        }
      : undefined;
  }
}
