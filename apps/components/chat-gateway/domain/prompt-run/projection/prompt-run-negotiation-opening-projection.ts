import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunNegotiationOpeningSession {
  readonly title: string;
  readonly recommendedAction: string;
}

export class PromptRunNegotiationOpeningProjection {
  static openedTrace(input: {
    readonly runId: string;
    readonly session: PromptRunNegotiationOpeningSession;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: 'sub_agent',
      type: 'guardrail',
      status: input.session.recommendedAction === 'reject_and_cancel' ? 'failed' : 'running',
      summary: `Agent negotiation opened: ${input.session.title} · ${input.session.recommendedAction}`,
      detail: input.session,
    };
  }
}
