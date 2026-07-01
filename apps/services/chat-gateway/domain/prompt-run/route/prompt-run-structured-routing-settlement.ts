import type {
  ConversationInstructionRoute,
  LlmRouteJudgement,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  PromptRunRoutingRouteSnapshot,
  PromptRunStructuredRouteDecision,
  PromptRunStructuredRouterGate,
  StructuredRouterConsultationState,
} from './prompt-run-routing-decision-projection.js';
import {
  PromptRunStructuredRouterPolicy,
} from './prompt-run-routing-decision-projection.js';

export interface PromptRunStructuredRoutingSelectedRoute<TOutput> {
  readonly output: TOutput;
  readonly route: ConversationInstructionRoute;
  readonly routeSnapshot: PromptRunRoutingRouteSnapshot;
  readonly signalProfile: unknown;
}

export type PromptRunStructuredRouteJudgementResult =
  | {
      readonly ok: true;
      readonly judgement: LlmRouteJudgement;
    }
  | {
      readonly ok: false;
      readonly error: string;
    };

export interface PromptRunStructuredRoutingResult<TOutput> {
  readonly output: TOutput;
  readonly decision?: PromptRunStructuredRouteDecision;
}

export class PromptRunStructuredRoutingSettlement<TOutput> {
  private constructor(
    private readonly input: {
      readonly deterministicOutput: TOutput;
      readonly deterministicRouteSnapshot: PromptRunRoutingRouteSnapshot;
      readonly gate: PromptRunStructuredRouterGate;
    },
  ) {}

  static fromDeterministicRoute<TOutput>(input: {
    readonly deterministicOutput: TOutput;
    readonly deterministicRouteSnapshot: PromptRunRoutingRouteSnapshot;
    readonly gate: PromptRunStructuredRouterGate;
  }): PromptRunStructuredRoutingSettlement<TOutput> {
    return new PromptRunStructuredRoutingSettlement(input);
  }

  consultationState(): StructuredRouterConsultationState {
    return PromptRunStructuredRouterPolicy
      .from(this.input.gate)
      .consultationState();
  }

  keepDeterministicRoute(): PromptRunStructuredRoutingResult<TOutput> {
    return {
      output: this.input.deterministicOutput,
    };
  }

  selectStructuredRoute(input: {
    readonly selectedRoute: PromptRunStructuredRoutingSelectedRoute<TOutput>;
    readonly judgement: LlmRouteJudgement;
  }): PromptRunStructuredRoutingResult<TOutput> {
    return {
      output: input.selectedRoute.output,
      decision: {
        kind: 'selected',
        route: input.selectedRoute.route,
        routeSnapshot: input.selectedRoute.routeSnapshot,
        judgement: input.judgement,
        signalProfile: input.selectedRoute.signalProfile,
      },
    };
  }

  fallback(error: string): PromptRunStructuredRoutingResult<TOutput> {
    return {
      output: this.input.deterministicOutput,
      decision: {
        kind: 'fallback',
        routeSnapshot: this.input.deterministicRouteSnapshot,
        error,
      },
    };
  }

  settleJudgement(input: {
    readonly judgementResult: PromptRunStructuredRouteJudgementResult;
    readonly selectedRouteFor: (
      judgement: LlmRouteJudgement
    ) => PromptRunStructuredRoutingSelectedRoute<TOutput>;
  }): PromptRunStructuredRoutingResult<TOutput> {
    if (!input.judgementResult.ok) {
      return this.fallback(input.judgementResult.error);
    }
    return this.selectStructuredRoute({
      selectedRoute: input.selectedRouteFor(input.judgementResult.judgement),
      judgement: input.judgementResult.judgement,
    });
  }
}
