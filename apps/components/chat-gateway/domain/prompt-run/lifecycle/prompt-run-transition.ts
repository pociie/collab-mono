import {
  PromptRunLifecycle,
  type PromptRunLifecycleStatus,
} from './prompt-run-lifecycle.js';

export interface PromptRunTransitionPersistence<TOutput = unknown> {
  readonly status?: PromptRunLifecycleStatus;
  readonly assistantMessage?: string;
  readonly runOutput?: TOutput;
}

export interface PromptRunTransitionResult<TRun, TOutput = unknown> {
  readonly run: TRun;
  readonly persistence: PromptRunTransitionPersistence<TOutput>;
  readonly qualityObservation: PromptRunTransitionQualityObservation;
}

type PromptRunPatch<TRun> = {
  readonly [TKey in keyof TRun]?: TRun[TKey];
} & {
  readonly status?: PromptRunLifecycleStatus;
};

type OrchestratorRunShape = {
  readonly id: string;
  readonly status: PromptRunLifecycleStatus;
  readonly finalAnswer?: string;
};

type SubAgentRunShape<TOutput = unknown> = {
  readonly id: string;
  readonly status: PromptRunLifecycleStatus;
  readonly output?: TOutput;
};

export class PromptRunTransition {
  static updateOrchestrator<TRun extends OrchestratorRunShape>(
    current: TRun,
    patch: PromptRunPatch<TRun>,
  ): PromptRunTransitionResult<TRun> {
    const run = { ...current, ...patch };
    return {
      run,
      persistence: {
        status: patch.status,
        assistantMessage: patch.finalAnswer,
      },
      qualityObservation: PromptRunTransitionQualityObservation.fromStatus(patch.status),
    };
  }

  static updateSubAgent<TRun extends SubAgentRunShape<TOutput>, TOutput = TRun['output']>(
    current: TRun,
    patch: PromptRunPatch<TRun>,
  ): PromptRunTransitionResult<TRun, TOutput> {
    const run = { ...current, ...patch };
    return {
      run,
      persistence: {
        status: patch.status,
        runOutput: patch.output as TOutput | undefined,
      },
      qualityObservation: PromptRunTransitionQualityObservation.fromStatus(patch.status),
    };
  }
}

export interface PromptRunTransitionQualityObservationCapture {
  readonly status: PromptRunLifecycleStatus;
}

export type PromptRunTransitionQualityObservationStep =
  | {
      readonly kind: 'capture';
      readonly status: PromptRunLifecycleStatus;
    }
  | {
      readonly kind: 'skip';
    };

export class PromptRunTransitionQualityObservation {
  private constructor(private readonly nextStatus: PromptRunLifecycleStatus | undefined) {}

  static fromStatus(status: PromptRunLifecycleStatus | undefined): PromptRunTransitionQualityObservation {
    return new PromptRunTransitionQualityObservation(status);
  }

  captureStep(): PromptRunTransitionQualityObservationStep {
    if (!this.nextStatus) return { kind: 'skip' };
    const observationStep = PromptRunLifecycle.at(this.nextStatus).qualityObservationState().step();
    if (observationStep.kind === 'skip') return { kind: 'skip' };
    return {
      kind: 'capture',
      status: observationStep.status,
    };
  }

  capture(): PromptRunTransitionQualityObservationCapture | undefined {
    const step = this.captureStep();
    if (step.kind === 'skip') return undefined;
    return { status: step.status };
  }
}
