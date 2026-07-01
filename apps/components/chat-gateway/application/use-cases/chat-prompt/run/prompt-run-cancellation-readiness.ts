import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  RunStore,
} from '../../../ports/outbound/run/run-store.js';
import {
  PromptRunCancellationReadiness as PromptRunCancellationReadObject,
  type PromptRunCancellationExecutionStep,
} from '../../../../domain/prompt-run/index.js';

export interface PromptRunCancellationReadinessPorts {
  readonly store: RunStore;
}

export class PromptRunCancellationReadiness {
  private constructor(private readonly ports: PromptRunCancellationReadinessPorts) {}

  static from(ports: PromptRunCancellationReadinessPorts): PromptRunCancellationReadiness {
    return new PromptRunCancellationReadiness(ports);
  }

  isCancelled(...runs: Array<OrchestratorRun | SubAgentRun | undefined>): boolean {
    return this.readinessFor(runs).isCancelled();
  }

  cancellationStep(...runs: Array<OrchestratorRun | SubAgentRun | undefined>): PromptRunCancellationExecutionStep {
    return this.readinessFor(runs).cancellationStep();
  }

  private readinessFor(
    runs: readonly (OrchestratorRun | SubAgentRun | undefined)[],
  ): PromptRunCancellationReadObject {
    return PromptRunCancellationReadObject.fromCancellationStates(
      runs.map(run => this.ports.store.isCancelled(run)),
    );
  }
}
