import {
  Score,
  type ScoreSnapshot,
} from './score.js';

export type SignalKind =
  | 'risk'
  | 'verification'
  | 'context'
  | 'authority'
  | 'conflict'
  | 'quality'
  | 'guardrail'
  | 'confidence';

export interface SignalSnapshot {
  readonly kind: SignalKind;
  readonly summary: string;
  readonly score?: ScoreSnapshot;
  readonly evidenceRefs: readonly string[];
}

export class Signal {
  private constructor(
    private readonly kindValue: SignalKind,
    private readonly summaryValue: string,
    private readonly scoreValue: Score | undefined,
    private readonly evidenceRefValues: readonly string[],
  ) {}

  static of(input: SignalSnapshot): Signal {
    const summary = input.summary.trim();
    if (!summary) {
      throw new Error('Gate signal summary is required.');
    }
    return new Signal(
      input.kind,
      summary,
      input.score ? Score.of(input.score) : undefined,
      [...input.evidenceRefs],
    );
  }

  static guardrailBlocked(input: {
    readonly hookName: string;
    readonly reason?: string;
  }): Signal {
    return Signal.of({
      kind: 'guardrail',
      summary: input.reason ?? `${input.hookName} blocked runtime preparation.`,
      evidenceRefs: [input.hookName],
    });
  }

  static confidence(input: {
    readonly decision: string;
    readonly score: number;
    readonly threshold: number;
  }): Signal {
    return Signal.of({
      kind: 'confidence',
      summary: `Runtime confidence decision is ${input.decision}.`,
      score: {
        value: input.score,
        threshold: input.threshold,
      },
      evidenceRefs: [input.decision],
    });
  }

  static contextMissing(missingContext: readonly string[]): Signal {
    return Signal.of({
      kind: 'context',
      summary: missingContext.length
        ? `Missing context: ${missingContext.join(', ')}`
        : 'Runtime confidence requires additional context.',
      evidenceRefs: [...missingContext],
    });
  }

  kind(): SignalKind {
    return this.kindValue;
  }

  score(): Score | undefined {
    return this.scoreValue;
  }

  evidenceRefs(): readonly string[] {
    return [...this.evidenceRefValues];
  }

  summary(): string {
    return this.summaryValue;
  }

  snapshot(): SignalSnapshot {
    return {
      kind: this.kindValue,
      summary: this.summaryValue,
      score: this.scoreValue?.snapshot(),
      evidenceRefs: [...this.evidenceRefValues],
    };
  }
}
