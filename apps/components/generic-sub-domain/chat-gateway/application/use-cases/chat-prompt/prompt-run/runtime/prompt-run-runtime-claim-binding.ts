import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { LocalWorkflowDeclaration } from '../../../../../domain/prompt-run/index.js';
import type { ChatPromptClientPort } from '../../../../ports/client/chat-client-port.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { RuntimeClaimBindingCollaboration } from '../../../../ports/outbound/run/run-state-collaboration.js';
import type { PromptRunRuntimeClaimReadinessSnapshot as DomainPromptRunRuntimeClaimReadinessSnapshot } from '../../../../../domain/prompt-run/index.js';
import { PromptRunRuntimeClaimBindingSettlement } from '../../../../../domain/prompt-run/index.js';

type PromptRunRuntimeClaimAgentEntry = TeamModelSettings['entries'][number];
type PromptRunRuntimeClaimReadinessSnapshot = DomainPromptRunRuntimeClaimReadinessSnapshot<
  PromptRunRuntimeClaimAgentEntry,
  LocalWorkflowDeclaration
>;

export interface PromptRunRuntimeClaimBindingInput {
  readonly orchestratorRun: OrchestratorRun;
  readonly readiness: PromptRunRuntimeClaimReadinessSnapshot;
}

export interface PromptRunRuntimeClaimBindingResult {
  readonly orchestratorRun: OrchestratorRun;
  readonly readiness: PromptRunRuntimeClaimReadinessSnapshot;
}

export class PromptRunRuntimeClaimBinding {
  private constructor(
    private readonly context: {
      readonly client: ChatPromptClientPort;
      readonly runs: RuntimeClaimBindingCollaboration;
    },
  ) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: RuntimeClaimBindingCollaboration;
  }): PromptRunRuntimeClaimBinding {
    return new PromptRunRuntimeClaimBinding({
      client: input.client,
      runs: input.runs,
    });
  }

  bind(input: PromptRunRuntimeClaimBindingInput): PromptRunRuntimeClaimBindingResult {
    const settlement = PromptRunRuntimeClaimBindingSettlement.from(input.readiness);
    const impact = settlement.bindingImpact();
    const orchestratorRun = this.context.runs.updateOrchestratorRun(
      this.context.client,
      input.orchestratorRun,
      impact.orchestratorPatch,
    );
    const persistedOrchestratorRun = this.context.runs.appendOrchestratorReasoning(
      this.context.client,
      orchestratorRun,
      impact.reasoningMessage,
    );
    this.context.runs.emitRunTrace(this.context.client, impact.reasoningTrace);
    return {
      orchestratorRun: persistedOrchestratorRun,
      readiness: input.readiness,
    };
  }
}
