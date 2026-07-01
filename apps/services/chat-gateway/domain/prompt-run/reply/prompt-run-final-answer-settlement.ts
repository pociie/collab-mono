import type {
  PromptReplyDeliverySnapshot,
} from './prompt-reply.js';
import {
  PromptReply,
} from './prompt-reply.js';

export interface PromptRunFinalAnswerDecision {
  readonly shouldStop?: boolean;
  readonly finalAnswer?: string;
}

export interface PromptRunCompletionDecision {
  readonly shouldStop?: boolean;
}

export interface PromptRunFinalAnswerPatch {
  readonly status: 'completed' | 'failed';
  readonly completedAt: number;
  readonly finalAnswer: string;
}

export type PromptRunCompletionStep =
  | {
      readonly kind: 'completed';
      readonly runStatus: 'completed';
      readonly outputKind: 'text';
    }
  | {
      readonly kind: 'failed';
      readonly runStatus: 'failed';
      readonly outputKind: 'error';
    };

export type PromptRunReplyDeliveryStep =
  | {
      readonly kind: 'available';
      readonly delivery: PromptReplyDeliverySnapshot;
    };

export interface PromptRunFinalAnswerImpact {
  readonly orchestratorPatch: PromptRunFinalAnswerPatch;
  readonly replyDelivery: PromptReplyDeliverySnapshot;
}

export class PromptRunCompletionOutcome {
  private constructor(private readonly stopped: boolean) {}

  static fromDecision(decision: PromptRunCompletionDecision | undefined): PromptRunCompletionOutcome {
    return new PromptRunCompletionOutcome(decision?.shouldStop === true);
  }

  step(): PromptRunCompletionStep {
    return this.stopped
      ? {
          kind: 'failed',
          runStatus: 'failed',
          outputKind: 'error',
        }
      : {
          kind: 'completed',
          runStatus: 'completed',
          outputKind: 'text',
        };
  }

  runStatus(): PromptRunFinalAnswerPatch['status'] {
    return this.step().runStatus;
  }

  outputKind(): 'text' | 'error' {
    return this.step().outputKind;
  }
}

export class PromptRunFinalAnswerSettlement {
  private constructor(
    private readonly input: {
      readonly baseAnswer: string;
      readonly decision?: PromptRunFinalAnswerDecision;
      readonly completedAt: number;
    },
  ) {}

  static from(input: {
    readonly baseAnswer: string;
    readonly decision?: PromptRunFinalAnswerDecision;
    readonly completedAt: number;
  }): PromptRunFinalAnswerSettlement {
    return new PromptRunFinalAnswerSettlement(input);
  }

  finalAnswer(): string {
    return this.input.decision?.finalAnswer ?? this.input.baseAnswer;
  }

  completionOutcome(): PromptRunCompletionOutcome {
    return PromptRunCompletionOutcome.fromDecision(this.input.decision);
  }

  completionStep(): PromptRunCompletionStep {
    return this.completionOutcome().step();
  }

  orchestratorPatch(): PromptRunFinalAnswerPatch {
    const completion = this.completionStep();
    return {
      status: completion.runStatus,
      completedAt: this.input.completedAt,
      finalAnswer: this.finalAnswer(),
    };
  }

  replyCompletion(): {
    readonly content: string;
    readonly completedAt: number;
  } {
    return {
      content: this.finalAnswer(),
      completedAt: this.input.completedAt,
    };
  }

  replyDelivery(input?: {
    readonly maxChunkLength?: number;
  }): PromptReplyDeliverySnapshot {
    return this.replyDeliveryStep(input).delivery;
  }

  replyDeliveryStep(input?: {
    readonly maxChunkLength?: number;
  }): PromptRunReplyDeliveryStep {
    return {
      kind: 'available',
      delivery: PromptReply.fromText(this.finalAnswer()).delivery({
        completedAt: this.input.completedAt,
        maxChunkLength: input?.maxChunkLength,
      }),
    };
  }

  finalAnswerImpact(input?: {
    readonly maxChunkLength?: number;
  }): PromptRunFinalAnswerImpact {
    return {
      orchestratorPatch: this.orchestratorPatch(),
      replyDelivery: this.replyDelivery(input),
    };
  }
}
