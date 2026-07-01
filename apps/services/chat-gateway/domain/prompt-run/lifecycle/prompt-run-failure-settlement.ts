import type {
  PromptRunTraceIntent,
} from './prompt-run-start.js';

export interface PromptRunFailureSubAgentPatch {
  readonly status: 'failed';
  readonly completedAt: number;
  readonly output: {
    readonly kind: 'error';
    readonly summary: string;
  };
}

export interface PromptRunFailureOrchestratorPatch {
  readonly status: 'failed';
  readonly completedAt: number;
  readonly finalAnswer: string;
}

export interface PromptRunSubAgentFailureImpact {
  readonly subAgentPatch: PromptRunFailureSubAgentPatch;
  readonly failedTrace: PromptRunTraceIntent;
}

export interface PromptRunOrchestratorFailureImpact {
  readonly orchestratorPatch: PromptRunFailureOrchestratorPatch;
  readonly failedTrace: PromptRunTraceIntent;
}

export class PromptRunFailureSettlement {
  private constructor(
    private readonly input: {
      readonly runId: string;
      readonly runKind: PromptRunTraceIntent['runKind'];
      readonly message: string;
      readonly completedAt: number;
    },
  ) {}

  static from(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly message: string;
    readonly completedAt: number;
  }): PromptRunFailureSettlement {
    return new PromptRunFailureSettlement(input);
  }

  subAgentPatch(): PromptRunFailureSubAgentPatch {
    return {
      status: 'failed',
      completedAt: this.input.completedAt,
      output: {
        kind: 'error',
        summary: this.input.message,
      },
    };
  }

  orchestratorPatch(): PromptRunFailureOrchestratorPatch {
    return {
      status: 'failed',
      completedAt: this.input.completedAt,
      finalAnswer: this.input.message,
    };
  }

  failedTrace(): PromptRunTraceIntent {
    return {
      runId: this.input.runId,
      runKind: this.input.runKind,
      type: 'error',
      status: 'failed',
      summary: this.input.message,
    };
  }

  subAgentFailureImpact(): PromptRunSubAgentFailureImpact {
    return {
      subAgentPatch: this.subAgentPatch(),
      failedTrace: this.failedTrace(),
    };
  }

  orchestratorFailureImpact(): PromptRunOrchestratorFailureImpact {
    return {
      orchestratorPatch: this.orchestratorPatch(),
      failedTrace: this.failedTrace(),
    };
  }
}
