import type {
  CoordinationExecutionConclusion,
  CoordinationRunOutput,
} from './coordination-execution-conclusion.js';

export type CoordinationRunTransition =
  | {
      readonly target: 'sub_agent';
      readonly runId: string;
      readonly cancel: false;
      readonly patch: {
        readonly status: 'completed';
        readonly completedAt: number;
        readonly output: CoordinationRunOutput;
      };
    }
  | {
      readonly target: 'sub_agent';
      readonly runId: string;
      readonly cancel: true;
      readonly patch: {
        readonly status: 'cancelled';
        readonly completedAt: number;
        readonly output: CoordinationRunOutput;
      };
    }
  | {
      readonly target: 'orchestrator';
      readonly runId: string;
      readonly cancel: false;
      readonly patch: {
        readonly status: 'completed';
        readonly completedAt: number;
        readonly finalAnswer: string;
      };
    }
  | {
      readonly target: 'orchestrator';
      readonly runId: string;
      readonly cancel: true;
      readonly patch: {
        readonly status: 'cancelled';
        readonly completedAt: number;
        readonly finalAnswer: string;
      };
    };

export interface CoordinationSubAgentRunPatch {
  readonly runId: string;
  readonly patch: Extract<CoordinationRunTransition, { readonly target: 'sub_agent' }>['patch'];
}

export interface CoordinationOrchestratorRunPatch {
  readonly runId: string;
  readonly patch: Extract<CoordinationRunTransition, { readonly target: 'orchestrator' }>['patch'];
}

export type CoordinationOrchestratorRunApplication =
  | {
      readonly kind: 'none';
    }
  | {
      readonly kind: 'patch';
      readonly patch: CoordinationOrchestratorRunPatch;
    };

export interface CoordinationRunApplications {
  readonly cancelledRunIds: readonly string[];
  readonly subAgentPatches: readonly CoordinationSubAgentRunPatch[];
  readonly orchestratorApplication: CoordinationOrchestratorRunApplication;
}

export class CoordinationRunApplicationPlan {
  private constructor(private readonly applications: CoordinationRunApplications) {}

  static from(applications: CoordinationRunApplications): CoordinationRunApplicationPlan {
    return new CoordinationRunApplicationPlan(applications);
  }

  orchestratorPatch(): CoordinationOrchestratorRunPatch | undefined {
    return this.applications.orchestratorApplication.kind === 'patch'
      ? this.applications.orchestratorApplication.patch
      : undefined;
  }
}

export interface CoordinationRunTransitionInput {
  readonly completedAt: number;
}

export type CoordinationRunTransitionStep =
  | {
      readonly kind: 'emit';
      readonly transition: CoordinationRunTransition;
    }
  | {
      readonly kind: 'skip';
      readonly reason:
        | 'no_primary_run_completion'
        | 'no_orchestrator_completion'
        | 'no_orchestrator_cancellation';
    };

export class CoordinationRunTransitionPlan {
  private constructor(private readonly conclusion: CoordinationExecutionConclusion) {}

  static from(conclusion: CoordinationExecutionConclusion): CoordinationRunTransitionPlan {
    return new CoordinationRunTransitionPlan(conclusion);
  }

  transitions(input: CoordinationRunTransitionInput): readonly CoordinationRunTransition[] {
    return this.transitionSteps(input)
      .flatMap(step => step.kind === 'emit' ? [step.transition] : []);
  }

  transitionSteps(input: CoordinationRunTransitionInput): readonly CoordinationRunTransitionStep[] {
    return [
      this.primaryRunTransitionStep(input),
      this.orchestratorCompletionTransitionStep(input),
      this.orchestratorCancellationTransitionStep(input),
      ...this.subAgentCancellationTransitions(input),
    ];
  }

  applications(input: CoordinationRunTransitionInput): CoordinationRunApplications {
    const transitions = this.transitions(input);
    const orchestratorPatch = transitions
      .filter((transition): transition is Extract<CoordinationRunTransition, { readonly target: 'orchestrator' }> =>
        transition.target === 'orchestrator',
      )
      .map(transition => ({
        runId: transition.runId,
        patch: transition.patch,
      }))[0];

    return {
      cancelledRunIds: transitions
        .filter(transition => transition.cancel)
        .map(transition => transition.runId),
      subAgentPatches: transitions
        .filter((transition): transition is Extract<CoordinationRunTransition, { readonly target: 'sub_agent' }> =>
          transition.target === 'sub_agent',
        )
        .map(transition => ({
          runId: transition.runId,
          patch: transition.patch,
        })),
      orchestratorApplication: orchestratorPatch
        ? { kind: 'patch', patch: orchestratorPatch }
        : { kind: 'none' },
    };
  }

  private primaryRunTransitionStep(
    input: CoordinationRunTransitionInput,
  ): CoordinationRunTransitionStep {
    const completion = this.conclusion.primaryRunCompletion;
    if (!completion) {
      return {
        kind: 'skip',
        reason: 'no_primary_run_completion',
      };
    }
    return {
      kind: 'emit',
      transition: {
        target: 'sub_agent',
        runId: completion.runId,
        cancel: false,
        patch: {
          status: 'completed',
          completedAt: input.completedAt,
          output: completion.output,
        },
      },
    };
  }

  private orchestratorCompletionTransitionStep(
    input: CoordinationRunTransitionInput,
  ): CoordinationRunTransitionStep {
    const completion = this.conclusion.orchestratorCompletion;
    if (!completion) {
      return {
        kind: 'skip',
        reason: 'no_orchestrator_completion',
      };
    }
    return {
      kind: 'emit',
      transition: {
        target: 'orchestrator',
        runId: completion.runId,
        cancel: false,
        patch: {
          status: 'completed',
          completedAt: input.completedAt,
          finalAnswer: completion.finalAnswer,
        },
      },
    };
  }

  private orchestratorCancellationTransitionStep(
    input: CoordinationRunTransitionInput,
  ): CoordinationRunTransitionStep {
    const cancellation = this.conclusion.orchestratorCancellation;
    if (!cancellation) {
      return {
        kind: 'skip',
        reason: 'no_orchestrator_cancellation',
      };
    }
    return {
      kind: 'emit',
      transition: {
        target: 'orchestrator',
        runId: cancellation.runId,
        cancel: true,
        patch: {
          status: 'cancelled',
          completedAt: input.completedAt,
          finalAnswer: cancellation.finalAnswer,
        },
      },
    };
  }

  private subAgentCancellationTransitions(
    input: CoordinationRunTransitionInput,
  ): readonly CoordinationRunTransitionStep[] {
    return this.conclusion.subAgentCancellations.map(cancellation => ({
      kind: 'emit' as const,
      transition: {
        target: 'sub_agent' as const,
        runId: cancellation.runId,
        cancel: true as const,
        patch: {
          status: 'cancelled' as const,
          completedAt: input.completedAt,
          output: cancellation.output,
        },
      },
    }));
  }
}
