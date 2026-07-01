import type {
  RunTraceEvent,
} from '../snapshot/prompt-run-record.js';

export type PromptRunConsensusTraceEmissionStep =
  | {
      readonly kind: 'emitted';
      readonly trace: RunTraceEvent;
    }
  | {
      readonly kind: 'none';
    };

export class PromptRunConsensusTraceEmission {
  private constructor(private readonly emittedTrace: RunTraceEvent | undefined) {}

  static emitted(trace: RunTraceEvent): PromptRunConsensusTraceEmission {
    return new PromptRunConsensusTraceEmission(trace);
  }

  static none(): PromptRunConsensusTraceEmission {
    return new PromptRunConsensusTraceEmission(undefined);
  }

  trace(): RunTraceEvent | undefined {
    return this.emittedTrace;
  }

  hasTrace(): boolean {
    return this.trace() !== undefined;
  }

  step(): PromptRunConsensusTraceEmissionStep {
    return this.emittedTrace
      ? {
          kind: 'emitted',
          trace: this.emittedTrace,
        }
      : {
          kind: 'none',
        };
  }
}
