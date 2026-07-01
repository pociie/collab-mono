import type {
  BuildHandoffContextPackagePlanInput,
  BuildHandoffContextPackagePlanOutput,
  MaterializeHandoffContextPackageInput,
} from './ports/inbound/build-handoff-context-package.js';
import type {
  HandoffContextPackage,
} from './chat-runtime-assembly.js';
import {
  type HandoffPlanningOutcome,
  HandoffContextLoadSet,
  HandoffContinuationReview,
  HandoffMaterialization,
  HandoffPlanningSession,
  HandoffPackagePlanningMaterial,
  type HandoffPackagePlanOpenInput,
  HandoffReloadPlanPolicy,
} from '../domain/handoff/index.js';
import {
  RuntimeOutputEvidence,
} from '../domain/runtime-session/index.js';

export class HandoffPackagePlanBuilder {
  constructor(
    private readonly openInputAssembler: HandoffPackagePlanOpenInputAssembly =
      new HandoffPackagePlanOpenInputAssembler(),
    private readonly outputAssembler: HandoffPackagePlanningOutputAssembly =
      new HandoffPackagePlanningOutputAssembler(),
  ) {}

  plan(input: BuildHandoffContextPackagePlanInput): BuildHandoffContextPackagePlanOutput {
    const outcome = HandoffPlanningSession.fromOptionalFlow({
      flow: this.openInputAssembler.assemble(input),
    }).outcome();

    return this.outputAssembler.assemble({ outcome });
  }
}

export interface HandoffPackagePlanningOutputAssembly {
  assemble(input: {
    readonly outcome: HandoffPlanningOutcome;
  }): BuildHandoffContextPackagePlanOutput;
}

export class HandoffPackagePlanningOutputAssembler implements HandoffPackagePlanningOutputAssembly {
  assemble(input: {
    readonly outcome: HandoffPlanningOutcome;
  }): BuildHandoffContextPackagePlanOutput {
    const { outcome } = input;
    return {
      plan: outcome.plan(),
      continuationReview: outcome.continuationReview(),
      filteredRefs: outcome.filteredRefs(),
      sufficiency: outcome.sufficiency(),
      budgetSummary: outcome.budgetSummary(),
    };
  }
}

export interface HandoffPackagePlanOpenInputAssembly {
  assemble(input: BuildHandoffContextPackagePlanInput): HandoffPackagePlanOpenInput | undefined;
}

export class HandoffPackagePlanOpenInputAssembler implements HandoffPackagePlanOpenInputAssembly {
  assemble(input: BuildHandoffContextPackagePlanInput): HandoffPackagePlanOpenInput | undefined {
    const handoff = input.assemblyInput.handoffFlow;
    if (!handoff) return undefined;

    const loads = HandoffContextLoadSet.from(input.contextLoads);
    const continuation = HandoffContinuationReview.from({
      continuationState: input.assemblyInput.continuationState,
      route: input.assemblyInput.route,
      workspacePath: input.assemblyInput.workspacePath,
    });
    const reloadPlan = HandoffReloadPlanPolicy.from(input.assemblyInput.handoffReloadPlan);
    const material = HandoffPackagePlanningMaterial.from({
      loads,
      continuationReview: continuation,
      reloadPlan,
    });
    const outputEvidence = RuntimeOutputEvidence.fromContract(input.outputContract);
    const handoffContextStrategy = handoff.spec?.context;
    return {
      workflowDeclarationId: handoff.id,
      continuationStateId: input.assemblyInput.continuationState?.id,
      fromAgentId: handoff.fromAgentId,
      toAgentId: handoff.toAgentId,
      trigger: handoff.spec?.trigger,
      handoffContextStrategy,
      task: {
        requestRefId: input.assemblyInput.requestRefId,
        route: input.assemblyInput.route,
        instruction: input.assemblyInput.content,
        outputKind: outputEvidence.kindLabel(),
        schemaName: outputEvidence.schemaName(),
      },
      primaryFlowId: input.assemblyInput.primaryFlowId,
      material,
      selectedCapabilities: input.selectedCapabilities,
      contextRefs: input.assemblyInput.contextRefs,
      revision: input.assemblyInput.continuationState?.revision,
      reloadPlan: input.assemblyInput.handoffReloadPlan,
    };
  }
}

export class HandoffContextPackageMaterializer {
  materialize(input: MaterializeHandoffContextPackageInput): HandoffContextPackage | undefined {
    return HandoffMaterialization.fromOptionalPlan({
      plan: input.assemblyPlan.handoff,
      assemblyPlanId: input.assemblyPlan.id,
      budgetExpectedUsage: input.assemblyPlan.budget.expectedUsage,
      compactAtRatio: 0.6,
    }).package();
  }
}
