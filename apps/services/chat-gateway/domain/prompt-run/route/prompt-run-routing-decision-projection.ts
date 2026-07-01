import type {
  ConversationInstructionRoute,
  LlmRouteJudgement,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';

export interface PromptRunRoutingRouteSnapshot {
  readonly id: string;
  readonly routeKind: string;
  readonly topology: string;
  readonly classifier: string;
  readonly confidence: number;
  readonly evidenceRefs: readonly string[];
  readonly policyRuleIds: readonly string[];
}

export type PromptRunStructuredRouteDecision =
  | {
      readonly kind: 'selected';
      readonly route: ConversationInstructionRoute;
      readonly routeSnapshot: PromptRunRoutingRouteSnapshot;
      readonly judgement: LlmRouteJudgement;
      readonly signalProfile: unknown;
    }
  | {
      readonly kind: 'fallback';
      readonly routeSnapshot: PromptRunRoutingRouteSnapshot;
      readonly error: string;
    };

export interface PromptRunStructuredRouterGate {
  readonly routeKind: string;
  readonly intentKind: string;
  readonly writePermission: string;
  readonly confidence: number;
}

export type StructuredRouterConsultationStep =
  | {
      readonly kind: 'consult';
    }
  | {
      readonly kind: 'skip';
    };

export class StructuredRouterConsultationState {
  private constructor(private readonly shouldConsult: boolean) {}

  static fromDecision(shouldConsult: boolean): StructuredRouterConsultationState {
    return new StructuredRouterConsultationState(shouldConsult);
  }

  requiresConsultation(): boolean {
    return this.shouldConsult;
  }

  step(): StructuredRouterConsultationStep {
    return this.shouldConsult ? { kind: 'consult' } : { kind: 'skip' };
  }
}

export class PromptRunStructuredRouterPolicy {
  private constructor(private readonly gate: PromptRunStructuredRouterGate) {}

  static from(gate: PromptRunStructuredRouterGate): PromptRunStructuredRouterPolicy {
    return new PromptRunStructuredRouterPolicy(gate);
  }

  consultationState(): StructuredRouterConsultationState {
    if (this.gate.intentKind === 'status_requested' || this.gate.intentKind === 'cancel_requested') {
      return StructuredRouterConsultationState.fromDecision(false);
    }
    if (this.gate.writePermission === 'denied') {
      return StructuredRouterConsultationState.fromDecision(false);
    }
    if (this.gate.routeKind === 'status_query') {
      return StructuredRouterConsultationState.fromDecision(false);
    }
    return StructuredRouterConsultationState.fromDecision(
      this.gate.confidence < 0.95 || this.gate.routeKind !== 'model_response',
    );
  }
}

export class PromptRunRoutingDecisionProjection {
  static structuredRouterTrace(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly decision: PromptRunStructuredRouteDecision;
  }): PromptRunTraceIntent {
    if (input.decision.kind === 'selected') {
      return {
        runId: input.runId,
        runKind: input.runKind,
        type: 'routing_decision',
        status: 'success',
        summary: `LLM structured router selected ${input.decision.route} via ${input.decision.routeSnapshot.topology}.`,
        detail: {
          judgement: input.decision.judgement,
          signalProfile: input.decision.signalProfile,
          routeSnapshot: input.decision.routeSnapshot,
        },
      };
    }
    return {
      runId: input.runId,
      runKind: input.runKind,
      type: 'routing_decision',
      status: 'failed',
      summary: 'LLM structured router failed; deterministic route contract is used.',
      detail: {
        error: input.decision.error,
        routeSnapshot: input.decision.routeSnapshot,
      },
    };
  }
}
