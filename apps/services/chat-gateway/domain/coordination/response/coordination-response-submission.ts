export type CoordinationResponseSubmissionStep =
  | {
      readonly kind: 'missing';
      readonly sessionId?: string;
      readonly responderId?: string;
    }
  | {
      readonly kind: 'ready';
      readonly sessionId: string;
      readonly responderId: string;
      readonly response: unknown;
    };

export interface CoordinationResponseSubmissionReady {
  readonly sessionId: string;
  readonly responderId: string;
  readonly response: unknown;
}

export class CoordinationResponseSubmission {
  private constructor(
    private readonly input: {
      readonly sessionId?: string;
      readonly responderId?: string;
      readonly response?: unknown;
    },
  ) {}

  static from(input: {
    readonly sessionId?: string;
    readonly responderId?: string;
    readonly response?: unknown;
  }): CoordinationResponseSubmission {
    return new CoordinationResponseSubmission(input);
  }

  step(): CoordinationResponseSubmissionStep {
    if (!this.input.sessionId || !this.input.responderId) {
      return {
        kind: 'missing',
        sessionId: this.input.sessionId,
        responderId: this.input.responderId,
      };
    }

    return {
      kind: 'ready',
      sessionId: this.input.sessionId,
      responderId: this.input.responderId,
      response: this.input.response,
    };
  }

  readySubmission(): CoordinationResponseSubmissionReady | undefined {
    const step = this.step();
    return step.kind === 'ready'
      ? {
          sessionId: step.sessionId,
          responderId: step.responderId,
          response: step.response,
        }
      : undefined;
  }
}
