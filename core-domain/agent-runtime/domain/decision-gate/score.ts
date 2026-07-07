export interface ScoreSnapshot {
  readonly value: number;
  readonly threshold?: number;
}

export interface ScoreAssessmentSnapshot {
  readonly value: number;
  readonly threshold?: number;
  readonly thresholdDefined: boolean;
  readonly belowThreshold: boolean;
}

export class ScoreAssessment {
  private constructor(private readonly value: ScoreAssessmentSnapshot) {}

  static from(score: Score): ScoreAssessment {
    const snapshot = score.snapshot();
    return new ScoreAssessment({
      value: snapshot.value,
      threshold: snapshot.threshold,
      thresholdDefined: snapshot.threshold !== undefined,
      belowThreshold: snapshot.threshold !== undefined && snapshot.value < snapshot.threshold,
    });
  }

  thresholdDefined(): boolean {
    return this.value.thresholdDefined;
  }

  isBelowThreshold(): boolean {
    return this.value.belowThreshold;
  }

  snapshot(): ScoreAssessmentSnapshot {
    return { ...this.value };
  }
}

export class Score {
  private constructor(
    private readonly value: number,
    private readonly threshold?: number,
  ) {}

  static of(input: ScoreSnapshot): Score {
    if (input.value < 0 || input.value > 1) {
      throw new Error('Gate score value must be between 0 and 1.');
    }

    if (input.threshold !== undefined && (input.threshold < 0 || input.threshold > 1)) {
      throw new Error('Gate score threshold must be between 0 and 1.');
    }

    return new Score(input.value, input.threshold);
  }

  assessment(): ScoreAssessment {
    return ScoreAssessment.from(this);
  }

  isBelowThreshold(): boolean {
    return this.assessment().isBelowThreshold();
  }

  snapshot(): ScoreSnapshot {
    return {
      value: this.value,
      threshold: this.threshold,
    };
  }
}
