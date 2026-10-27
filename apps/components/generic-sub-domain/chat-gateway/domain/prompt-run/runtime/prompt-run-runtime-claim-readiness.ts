import type { AgentRuntimeUserProfile } from './prompt-run-runtime-snapshots.js';
import {
  PromptRunOrchestrationTracePlan,
  type PromptRunRuntimeClaimExecutionPlan,
} from '../projection/prompt-run-orchestration-trace-plan.js';
import { PromptRunRuntimeCollaborationContext } from './prompt-run-runtime-collaboration.js';
import type {
  PromptRunRuntimeAgentClaimSelectionSnapshot,
  PromptRunRuntimeClaimAgentEntry,
  PromptRunRuntimeClaimDeclaration,
  PromptRunRoutingMode,
} from './prompt-run-runtime-claim-projection.js';
import type { PromptRunTraceIntent } from '../lifecycle/prompt-run-start.js';
import type { PromptRouteContext } from '../route/prompt-route-context.js';
import type { PromptRuntimeRoute } from '../route/prompt-route.js';
import type { RoutedPromptRequest } from '../route/routed-prompt-request.js';

export type PromptRunRuntimeClaimSettings<
  TEntry extends PromptRunRuntimeClaimAgentEntry = PromptRunRuntimeClaimAgentEntry,
  TWorkflowDeclaration extends PromptRunRuntimeClaimDeclaration = PromptRunRuntimeClaimDeclaration,
> = {
  readonly entries: readonly TEntry[];
  readonly declarations: readonly TWorkflowDeclaration[];
  readonly contextEvidence?: unknown;
};

export type PromptRunRuntimeClaimReadinessSnapshot<
  TEntry extends PromptRunRuntimeClaimAgentEntry = PromptRunRuntimeClaimAgentEntry,
  TWorkflowDeclaration extends PromptRunRuntimeClaimDeclaration = PromptRunRuntimeClaimDeclaration,
> = {
  readonly runtimeRoute: PromptRuntimeRoute;
  readonly runtimeClaim: PromptRunRuntimeAgentClaimSelectionSnapshot<TEntry>;
  readonly primaryFlowId: string;
  readonly boundFlowIds: string[];
  readonly handoffFlow?: TWorkflowDeclaration;
  readonly execution: PromptRunRuntimeClaimExecutionPlan;
};

export class PromptRunRuntimeClaimReadiness<
  TEntry extends PromptRunRuntimeClaimAgentEntry = PromptRunRuntimeClaimAgentEntry,
  TWorkflowDeclaration extends PromptRunRuntimeClaimDeclaration = PromptRunRuntimeClaimDeclaration,
> {
  private constructor(
    private readonly input: {
      readonly routedPrompt: RoutedPromptRequest;
      readonly routingMode: PromptRunRoutingMode;
      readonly routeContext: PromptRouteContext;
      readonly teamSettings: PromptRunRuntimeClaimSettings<TEntry, TWorkflowDeclaration>;
      readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
      readonly routingContextSummary: unknown;
    },
  ) {}

  static from<
    TEntry extends PromptRunRuntimeClaimAgentEntry,
    TWorkflowDeclaration extends PromptRunRuntimeClaimDeclaration,
  >(input: {
    readonly routedPrompt: RoutedPromptRequest;
    readonly routingMode: PromptRunRoutingMode;
    readonly routeContext: PromptRouteContext;
    readonly teamSettings: PromptRunRuntimeClaimSettings<TEntry, TWorkflowDeclaration>;
    readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
    readonly routingContextSummary: unknown;
  }): PromptRunRuntimeClaimReadiness<TEntry, TWorkflowDeclaration> {
    return new PromptRunRuntimeClaimReadiness(input);
  }

  prepareTrace(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
  }): PromptRunRuntimeClaimReadinessSnapshot<TEntry, TWorkflowDeclaration> {
    const promptRoute = this.input.routedPrompt.promptRoute();
    const runtimeRoute = this.input.routedPrompt.runtimeRoute();
    const runtimeCollaboration = PromptRunRuntimeCollaborationContext.from({
      route: runtimeRoute,
      entries: this.input.teamSettings.entries,
      declarations: this.input.teamSettings.declarations,
      profile: this.input.agentRuntimeProfile,
    });
    const runtimeClaim = runtimeCollaboration.runtimeClaim();
    const primaryFlowId = runtimeClaim.primaryFlowId;
    const boundFlowIds = [...runtimeClaim.flowIds];
    const handoffFlow = this.input.teamSettings.declarations.find(
      declaration => declaration.id === primaryFlowId,
    );
    const execution = PromptRunOrchestrationTracePlan.runtimeClaimExecution({
      runId: input.runId,
      runKind: input.runKind,
      routeLabel: promptRoute.label(),
      routingMode: this.input.routingMode,
      route: this.input.routedPrompt.route(),
      runtimeRoute,
      routeSnapshot: this.input.routeContext.runtimeClaimRouteSnapshot(),
      routingContextSummary: this.input.routingContextSummary,
      contextEvidenceSettings: this.input.teamSettings.contextEvidence,
      boundFlowIds,
      runtimeClaim,
    });
    return {
      runtimeRoute,
      runtimeClaim,
      primaryFlowId,
      boundFlowIds,
      handoffFlow,
      execution,
    };
  }
}
