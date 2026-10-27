import type {
  AgentWorkflowRouteContract,
  ContinuationSignal,
  ConversationExecutionScopeBinding,
  ConversationInstructionRoute,
  ConversationRequestRef,
  ConversationRouteExecutionExpectation,
  InstructionIntent,
  InstructionSignalProfile,
  LlmRouteJudgement,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import { projectConversationRouteExecutionExpectation } from '../snapshot/prompt-run-conversation-snapshots.js';
import { PromptRoute, type PromptRuntimeRoute } from './prompt-route.js';
import { PromptRouteControl } from './prompt-route-control.js';
import { PromptRouteContext } from './prompt-route-context.js';
import { PromptRouteExecutionAuthority } from './prompt-route-execution-authority.js';
import type {
  PromptRunStructuredRouteDecision,
  PromptRunStructuredRouterGate,
  StructuredRouterConsultationState,
} from './prompt-run-routing-decision-projection.js';
import { PromptRunStructuredRoutingSettlement } from './prompt-run-structured-routing-settlement.js';
import type { PromptRunStructuredRouteJudgementResult } from './prompt-run-structured-routing-settlement.js';

export interface RoutedPromptRequestOutput {
  readonly intent: InstructionIntent;
  readonly signalProfile: InstructionSignalProfile;
  readonly continuationSignal: ContinuationSignal;
  readonly route: ConversationInstructionRoute;
  readonly routeContract: AgentWorkflowRouteContract;
  readonly requestRef: ConversationRequestRef;
  readonly executionScope: ConversationExecutionScopeBinding;
}

export class RoutedPromptRequest<
  TOutput extends RoutedPromptRequestOutput = RoutedPromptRequestOutput,
> {
  private constructor(
    private readonly output: TOutput,
    private readonly structuredDecision?: PromptRunStructuredRouteDecision,
  ) {}

  static from<TOutput extends RoutedPromptRequestOutput>(
    output: TOutput,
  ): RoutedPromptRequest<TOutput> {
    return new RoutedPromptRequest(output);
  }

  requestRef(): TOutput['requestRef'] {
    return this.output.requestRef;
  }

  executionScope(): TOutput['executionScope'] {
    return this.output.executionScope;
  }

  route(): TOutput['route'] {
    return this.output.route;
  }

  routeContract(): TOutput['routeContract'] {
    return this.output.routeContract;
  }

  routeControl(): PromptRouteControl {
    return PromptRouteControl.fromRouteContract(this.output.routeContract);
  }

  routeContext(): PromptRouteContext {
    return PromptRouteContext.fromRouteContract(this.output.routeContract);
  }

  routeExecutionAuthority(): PromptRouteExecutionAuthority {
    return PromptRouteExecutionAuthority.fromRouteContract(this.output.routeContract);
  }

  routeExecutionExpectation(): ConversationRouteExecutionExpectation {
    return projectConversationRouteExecutionExpectation(this.output.routeContract);
  }

  continuationSignal(): TOutput['continuationSignal'] {
    return this.output.continuationSignal;
  }

  promptRoute(): PromptRoute {
    return PromptRoute.fromConversationRoute(this.output.route);
  }

  runtimeRoute(): PromptRuntimeRoute {
    return this.promptRoute().runtimeRoute();
  }

  structuredRouterGate(): PromptRunStructuredRouterGate {
    return {
      routeKind: this.output.route,
      intentKind: this.output.intent.kind,
      writePermission: this.output.intent.writePermission,
      confidence: this.output.intent.confidence,
    };
  }

  structuredRouterConsultation(): StructuredRouterConsultationState {
    return this.structuredRoutingSettlement().consultationState();
  }

  requiresStructuredRouterConsultation(): boolean {
    return this.structuredRouterConsultation().requiresConsultation();
  }

  selectStructuredRoute(
    output: TOutput,
    judgement: LlmRouteJudgement,
  ): RoutedPromptRequest<TOutput> {
    const settled = this.structuredRoutingSettlement().selectStructuredRoute({
      selectedRoute: {
        output,
        route: output.route,
        routeSnapshot: PromptRouteContext.fromRouteContract(
          output.routeContract,
        ).routingRouteSnapshot(),
        signalProfile: output.signalProfile,
      },
      judgement,
    });
    return new RoutedPromptRequest(settled.output, settled.decision);
  }

  fallbackStructuredRoute(error: string): RoutedPromptRequest<TOutput> {
    const settled = this.structuredRoutingSettlement().fallback(error);
    return new RoutedPromptRequest(settled.output, settled.decision);
  }

  settleStructuredRoute(input: {
    readonly judgementResult: PromptRunStructuredRouteJudgementResult;
    readonly selectedOutputFor: (judgement: LlmRouteJudgement) => TOutput;
  }): RoutedPromptRequest<TOutput> {
    const settled = this.structuredRoutingSettlement().settleJudgement({
      judgementResult: input.judgementResult,
      selectedRouteFor: judgement => {
        const output = input.selectedOutputFor(judgement);
        return {
          output,
          route: output.route,
          routeSnapshot: PromptRouteContext.fromRouteContract(
            output.routeContract,
          ).routingRouteSnapshot(),
          signalProfile: output.signalProfile,
        };
      },
    });
    return new RoutedPromptRequest(settled.output, settled.decision);
  }

  structuredRouteDecision(): PromptRunStructuredRouteDecision | undefined {
    return this.structuredDecision;
  }

  private structuredRoutingSettlement(): PromptRunStructuredRoutingSettlement<TOutput> {
    return PromptRunStructuredRoutingSettlement.fromDeterministicRoute({
      deterministicOutput: this.output,
      deterministicRouteSnapshot: PromptRouteContext.fromRouteContract(
        this.output.routeContract,
      ).routingRouteSnapshot(),
      gate: this.structuredRouterGate(),
    });
  }
}
