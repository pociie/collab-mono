export interface PromptRunStatusNegotiationFields<TCoordination, TSession> {
  readonly activeCoordinations: readonly TCoordination[];
  readonly recentResolvedCoordinations: readonly TCoordination[];
  readonly activeNegotiationSessions: readonly TSession[];
  readonly recentResolvedNegotiationSessions: readonly TSession[];
}

export class PromptRunStatusNegotiationProjection<TCoordination, TSession> {
  private constructor(
    private readonly projection: PromptRunStatusNegotiationFields<TCoordination, TSession>,
  ) {}

  static from<TCoordination, TSession>(input: {
    readonly activeSessions: readonly TSession[];
    readonly recentResolvedSessions: readonly TSession[];
    readonly coordinationsFromSessions: (sessions: readonly TSession[]) => readonly TCoordination[];
  }): PromptRunStatusNegotiationProjection<TCoordination, TSession> {
    return new PromptRunStatusNegotiationProjection({
      activeCoordinations: input.coordinationsFromSessions(input.activeSessions),
      recentResolvedCoordinations: input.coordinationsFromSessions(input.recentResolvedSessions),
      activeNegotiationSessions: [...input.activeSessions],
      recentResolvedNegotiationSessions: [...input.recentResolvedSessions],
    });
  }

  snapshot(): PromptRunStatusNegotiationFields<TCoordination, TSession> {
    return this.projection;
  }
}

export class PromptRunStatusView<TSnapshot extends object> {
  private constructor(private readonly status: TSnapshot) {}

  static from<TSnapshot extends object>(status: TSnapshot): PromptRunStatusView<TSnapshot> {
    return new PromptRunStatusView(status);
  }

  withNegotiations<TCoordination, TSession>(
    projection: PromptRunStatusNegotiationProjection<TCoordination, TSession>,
  ): TSnapshot & PromptRunStatusNegotiationFields<TCoordination, TSession> {
    return {
      ...this.status,
      ...projection.snapshot(),
    };
  }
}
