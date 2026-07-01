import type {
  AgentCapabilityCard,
  DynamicWorkflowValidationReport,
  MaterializeDynamicWorkflowPlan,
  MaterializeDynamicWorkflowPlanInput,
  MaterializedDynamicWorkflowPlan,
  ValidateDynamicWorkflowPlan,
  ValidateDynamicWorkflowPlanInput,
} from '../ports/inbound/plan-dynamic-workflow.js';
import {
  DynamicWorkflowAgentCapabilityCatalog,
  DynamicWorkflowPlanMaterialization,
  DynamicWorkflowPlanValidation,
} from '../../domain/workflow-declaration/index.js';

export function agentCapabilityCardsFromCandidates(
  candidates?: readonly {
    readonly id: string;
    readonly name?: string;
    readonly tier?: 'team' | 'personal';
    readonly scope?: readonly string[];
    readonly description?: string;
    readonly skills?: readonly string[];
    readonly mcps?: readonly string[];
    readonly assistantHooks?: readonly string[];
    readonly preferredRoutes?: readonly string[];
    readonly outputKinds?: readonly string[];
    readonly riskProfile?: string;
  }[],
): AgentCapabilityCard[] {
  return DynamicWorkflowAgentCapabilityCatalog.fromCandidates(candidates);
}

export function createValidateDynamicWorkflowPlanUseCase(): ValidateDynamicWorkflowPlan {
  const runner = new DynamicWorkflowPlanValidationRunner();

  return {
    conduct(input: ValidateDynamicWorkflowPlanInput): DynamicWorkflowValidationReport {
      return runner.validate(input);
    },
  };
}

export function createMaterializeDynamicWorkflowPlanUseCase(deps: {
  readonly validator: ValidateDynamicWorkflowPlan;
  readonly inputAssembler?: DynamicWorkflowMaterializationInputAssembly;
}): MaterializeDynamicWorkflowPlan {
  const runner = new DynamicWorkflowPlanMaterializationRunner(
    deps.validator,
    deps.inputAssembler,
  );

  return {
    conduct(input: MaterializeDynamicWorkflowPlanInput): MaterializedDynamicWorkflowPlan {
      return runner.materialize(input);
    },
  };
}

export class DynamicWorkflowPlanValidationRunner {
  validate(input: ValidateDynamicWorkflowPlanInput): DynamicWorkflowValidationReport {
    return DynamicWorkflowPlanValidation.outcome(input).report();
  }
}

export interface DynamicWorkflowMaterializationInputAssembly {
  assemble(input: {
    readonly request: MaterializeDynamicWorkflowPlanInput;
    readonly validator: ValidateDynamicWorkflowPlan;
  }): Parameters<typeof DynamicWorkflowPlanMaterialization.materialize>[0];
}

export class DefaultDynamicWorkflowMaterializationInputAssembler
implements DynamicWorkflowMaterializationInputAssembly {
  assemble(input: {
    readonly request: MaterializeDynamicWorkflowPlanInput;
    readonly validator: ValidateDynamicWorkflowPlan;
  }): Parameters<typeof DynamicWorkflowPlanMaterialization.materialize>[0] {
    return DynamicWorkflowMaterializationRequestMaterial.from({
      input: input.request,
      validator: input.validator,
    }).materializationInput();
  }
}

export class DynamicWorkflowPlanMaterializationRunner {
  constructor(
    private readonly validator: ValidateDynamicWorkflowPlan,
    private readonly inputAssembler: DynamicWorkflowMaterializationInputAssembly =
      new DefaultDynamicWorkflowMaterializationInputAssembler(),
  ) {}

  materialize(input: MaterializeDynamicWorkflowPlanInput): MaterializedDynamicWorkflowPlan {
    return DynamicWorkflowPlanMaterialization.materialize(
      this.inputAssembler.assemble({
        request: input,
        validator: this.validator,
      }),
    );
  }
}

export class DynamicWorkflowMaterializationRequestMaterial {
  private constructor(private readonly input: {
    readonly request: MaterializeDynamicWorkflowPlanInput;
    readonly validation: DynamicWorkflowValidationReport;
  }) {}

  static from(input: {
    readonly input: MaterializeDynamicWorkflowPlanInput;
    readonly validator: ValidateDynamicWorkflowPlan;
  }): DynamicWorkflowMaterializationRequestMaterial {
    return new DynamicWorkflowMaterializationRequestMaterial({
      request: input.input,
      validation: input.validator.conduct({
        plan: input.input.plan,
        availableAgents: input.input.availableAgents,
      }),
    });
  }

  materializationInput(): Parameters<typeof DynamicWorkflowPlanMaterialization.materialize>[0] {
    return {
      id: this.input.request.id,
      plan: this.input.request.plan,
      userInstruction: this.input.request.userInstruction,
      toolLoads: this.input.request.assemblyPlan.toolLoads,
      availableAgents: this.input.request.availableAgents,
      validation: this.input.validation,
    };
  }
}
