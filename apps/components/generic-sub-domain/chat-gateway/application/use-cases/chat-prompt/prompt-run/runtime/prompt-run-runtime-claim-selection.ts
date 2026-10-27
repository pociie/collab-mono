import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../../domain/prompt-run/index.js';
import type { ChatPromptClientPort } from '../../../../ports/client/chat-client-port.js';
import type { AgentRuntimeUserProfile } from '../../../../ports/outbound/runtime/index.js';

import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { RuntimeClaimBindingCollaboration } from '../../../../ports/outbound/run/run-state-collaboration.js';
import type { PromptRunShadowLegacyAutoRouteObserver } from '../../../../ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type { PromptRouteContext, RoutedPromptRequest } from '../../prompt-route/index.js';
import {
  PromptRunRuntimeClaimReadiness,
  type PromptRunRoutingMode,
  type PromptRunRuntimeClaimSettings,
  type PromptRunRuntimeClaimReadinessSnapshot as DomainPromptRunRuntimeClaimReadinessSnapshot,
} from '../../../../../domain/prompt-run/index.js';
import {
  type PromptRunRuntimeClaimBindingInput,
  type PromptRunRuntimeClaimBindingResult,
  PromptRunRuntimeClaimBinding,
} from './prompt-run-runtime-claim-binding.js';

type RuntimeClaimReadinessFactoryInput = {
  readonly routedPrompt: RoutedPromptRequest;
  readonly routingMode: PromptRunRoutingMode;
  readonly routeContext: PromptRouteContext;
  readonly teamSettings: PromptRunRuntimeClaimSettings<
    PromptRunRuntimeClaimAgentEntry,
    LocalWorkflowDeclaration
  >;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly routingContextSummary: unknown;
};
type PromptRunRuntimeClaimAgentEntry = TeamModelSettings['entries'][number];
type PromptRunRuntimeClaimReadinessSnapshot = DomainPromptRunRuntimeClaimReadinessSnapshot<
  PromptRunRuntimeClaimAgentEntry,
  LocalWorkflowDeclaration
>;
export interface RuntimeClaimSelectionResult extends PromptRunRuntimeClaimBindingResult {}

export interface PromptRunRuntimeClaimSelectionInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly routedPrompt: RoutedPromptRequest;
  readonly routingMode: PromptRunRoutingMode;
  readonly routeContext: PromptRouteContext;
  readonly teamSettings: PromptRunRuntimeClaimSettings<
    PromptRunRuntimeClaimAgentEntry,
    LocalWorkflowDeclaration
  >;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly routingContextSummary: unknown;
}

export interface RuntimeClaimReadiness {
  prepareTrace(input: {
    readonly runId: string;
    readonly runKind: 'orchestrator' | 'sub_agent';
  }): PromptRunRuntimeClaimReadinessSnapshot;
}

export interface PromptRunRuntimeClaimBinder {
  bind(input: PromptRunRuntimeClaimBindingInput): RuntimeClaimSelectionResult;
}

export class PromptRunRuntimeClaimSelection {
  private constructor(
    private readonly context: {
      readonly createReadiness: (input: RuntimeClaimReadinessFactoryInput) => RuntimeClaimReadiness;
      readonly binding: PromptRunRuntimeClaimBinder;
      readonly legacyAutoRouteObserver: PromptRunShadowLegacyAutoRouteObserver;
    },
  ) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: RuntimeClaimBindingCollaboration;
    readonly createReadiness?: (input: RuntimeClaimReadinessFactoryInput) => RuntimeClaimReadiness;
    readonly binding?: PromptRunRuntimeClaimBinder;
    readonly legacyAutoRouteObserver?: PromptRunShadowLegacyAutoRouteObserver;
  }): PromptRunRuntimeClaimSelection {
    return new PromptRunRuntimeClaimSelection({
      createReadiness: input.createReadiness ?? PromptRunRuntimeClaimReadiness.from,
      binding:
        input.binding ??
        PromptRunRuntimeClaimBinding.from({
          client: input.client,
          runs: input.runs,
        }),
      legacyAutoRouteObserver:
        input.legacyAutoRouteObserver ?? Object.freeze({ observe: () => undefined }),
    });
  }

  select(input: PromptRunRuntimeClaimSelectionInput): RuntimeClaimSelectionResult {
    const readiness: PromptRunRuntimeClaimReadinessSnapshot = this.context
      .createReadiness({
        routedPrompt: input.routedPrompt,
        routingMode: input.routingMode,
        routeContext: input.routeContext,
        teamSettings: input.teamSettings,
        agentRuntimeProfile: input.agentRuntimeProfile,
        routingContextSummary: input.routingContextSummary,
      })
      .prepareTrace({
        runId: input.orchestratorRun.id,
        runKind: 'orchestrator',
      });

    try {
      this.context.legacyAutoRouteObserver.observe({
        requestRefId: input.orchestratorRun.requestRefId,
        autoRouteSelected: readiness.runtimeClaim.legacyAutoRouteSelected,
      });
    } catch {
      // A private compatibility observation must never change the effective claim.
    }

    return this.context.binding.bind({
      orchestratorRun: input.orchestratorRun,
      readiness,
    } satisfies PromptRunRuntimeClaimBindingInput);
  }
}
