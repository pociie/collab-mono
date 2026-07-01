import type {
  ContextEvidenceContinuationCommand,
} from '../outcome/coordination-outcome.js';
import type {
  CoordinationExecutionConclusion,
  CoordinationReplyProjection,
  CoordinationTraceProjection,
} from './coordination-execution-conclusion.js';
import type {
  CoordinationRunApplications,
  CoordinationRunTransition,
  CoordinationRunTransitionStep,
} from './coordination-run-transition.js';
import { CoordinationRunTransitionPlan } from './coordination-run-transition.js';

export type {
  CoordinationOrchestratorRunApplication,
  CoordinationOrchestratorRunPatch,
  CoordinationRunApplications,
  CoordinationRunTransition,
  CoordinationRunTransitionStep,
  CoordinationSubAgentRunPatch,
} from './coordination-run-transition.js';

export interface CoordinationResolutionSettlementInput {
  readonly completedAt: number;
}

export interface CoordinationResolutionSettlementResult {
  readonly continuationCommand?: ContextEvidenceContinuationCommand;
}

export interface CoordinationResolutionImpact {
  readonly runTraceIntents: readonly CoordinationTraceProjection[];
  readonly runApplications: CoordinationRunApplications;
  readonly replyDelivery: CoordinationReplyDelivery;
  readonly result: CoordinationResolutionSettlementResult;
}

export type CoordinationReplyDelivery =
  | {
      readonly kind: 'none';
    }
  | {
      readonly kind: 'completion';
      readonly content: string;
      readonly requestRef: CoordinationReplyProjection['requestRef'];
      readonly completedAt: number;
    }
  | {
      readonly kind: 'error';
      readonly message: string;
      readonly requestRef: CoordinationReplyProjection['requestRef'];
    };

export type CoordinationReplyStep =
  | {
      readonly kind: 'available';
      readonly reply: CoordinationReplyProjection;
    }
  | {
      readonly kind: 'none';
    };

export interface CoordinationReplyErrorPublication {
  readonly message: string;
  readonly requestRef: CoordinationReplyProjection['requestRef'];
}

export interface CoordinationReplyCompletionPublication {
  readonly content: string;
  readonly requestRef: CoordinationReplyProjection['requestRef'];
  readonly completedAt: number;
}

export class CoordinationReplyPublication {
  private constructor(private readonly delivery: CoordinationReplyDelivery) {}

  static from(delivery: CoordinationReplyDelivery): CoordinationReplyPublication {
    return new CoordinationReplyPublication(delivery);
  }

  error(): CoordinationReplyErrorPublication | undefined {
    return this.delivery.kind === 'error'
      ? {
          message: this.delivery.message,
          requestRef: this.delivery.requestRef,
        }
      : undefined;
  }

  completion(): CoordinationReplyCompletionPublication | undefined {
    return this.delivery.kind === 'completion'
      ? {
          content: this.delivery.content,
          requestRef: this.delivery.requestRef,
          completedAt: this.delivery.completedAt,
        }
      : undefined;
  }
}

export class CoordinationResolutionSettlementPlan {
  private constructor(private readonly conclusion: CoordinationExecutionConclusion) {}

  static from(conclusion: CoordinationExecutionConclusion): CoordinationResolutionSettlementPlan {
    return new CoordinationResolutionSettlementPlan(conclusion);
  }

  runTraceIntents(): readonly CoordinationTraceProjection[] {
    return [
      this.conclusion.guardrailTrace,
      this.conclusion.continuationTrace,
    ].filter((trace): trace is CoordinationTraceProjection => Boolean(trace));
  }

  runTransitions(input: CoordinationResolutionSettlementInput): readonly CoordinationRunTransition[] {
    return CoordinationRunTransitionPlan.from(this.conclusion).transitions(input);
  }

  runTransitionSteps(input: CoordinationResolutionSettlementInput): readonly CoordinationRunTransitionStep[] {
    return CoordinationRunTransitionPlan.from(this.conclusion).transitionSteps(input);
  }

  runApplications(input: CoordinationResolutionSettlementInput): CoordinationRunApplications {
    return CoordinationRunTransitionPlan.from(this.conclusion).applications(input);
  }

  reply(): CoordinationReplyProjection | undefined {
    const step = this.replyStep();
    return step.kind === 'available' ? step.reply : undefined;
  }

  replyStep(): CoordinationReplyStep {
    return this.conclusion.reply
      ? {
          kind: 'available',
          reply: this.conclusion.reply,
        }
      : {
          kind: 'none',
        };
  }

  replyDelivery(input: CoordinationResolutionSettlementInput): CoordinationReplyDelivery {
    const replyStep = this.replyStep();
    if (replyStep.kind === 'none') return { kind: 'none' };
    return replyStep.reply.kind === 'error'
      ? {
          kind: 'error',
          message: replyStep.reply.message,
          requestRef: replyStep.reply.requestRef,
        }
      : {
          kind: 'completion',
          content: replyStep.reply.content,
          requestRef: replyStep.reply.requestRef,
          completedAt: input.completedAt,
        };
  }

  result(): CoordinationResolutionSettlementResult {
    return this.conclusion.continuationCommand
      ? { continuationCommand: this.conclusion.continuationCommand }
      : {};
  }

  resolutionImpact(input: CoordinationResolutionSettlementInput): CoordinationResolutionImpact {
    return {
      runTraceIntents: this.runTraceIntents(),
      runApplications: this.runApplications(input),
      replyDelivery: this.replyDelivery(input),
      result: this.result(),
    };
  }

}
