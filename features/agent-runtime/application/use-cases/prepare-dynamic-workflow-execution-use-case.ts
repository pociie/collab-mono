import type {
  DynamicWorkflowExecutionPreparation,
  PrepareDynamicWorkflowExecution,
  PrepareDynamicWorkflowExecutionInput,
} from '../ports/inbound/prepare-dynamic-workflow-execution.js';
import {
  chatRuntimeRouteOf,
  type ChatRuntimeRouteRequirement,
} from '../chat-runtime-policy.js';
import {
  type DynamicWorkflowPreparedExecution,
  DynamicWorkflowExecutionPreparationPlan,
} from '../../domain/workflow-declaration/index.js';

export interface PrepareDynamicWorkflowExecutionDependencies {
  readonly inputAssembler?: DynamicWorkflowExecutionPreparationInputAssembly;
  readonly preparationAssembler?: DynamicWorkflowExecutionPreparationAssembly;
}

export interface DynamicWorkflowExecutionRouteRequirementSource {
  requirementFor(input: Pick<PrepareDynamicWorkflowExecutionInput, 'route'>): ChatRuntimeRouteRequirement;
}

export class ChatRuntimeDynamicWorkflowExecutionRouteRequirementSource
implements DynamicWorkflowExecutionRouteRequirementSource {
  requirementFor(input: Pick<PrepareDynamicWorkflowExecutionInput, 'route'>): ChatRuntimeRouteRequirement {
    return chatRuntimeRouteOf(input.route).requirement();
  }
}

export interface DynamicWorkflowExecutionPreparationInputAssembly {
  assemble(input: PrepareDynamicWorkflowExecutionInput): Parameters<typeof DynamicWorkflowExecutionPreparationPlan.from>[0];
}

export class DefaultDynamicWorkflowExecutionPreparationInputAssembler
implements DynamicWorkflowExecutionPreparationInputAssembly {
  constructor(
    private readonly routeRequirementSource: DynamicWorkflowExecutionRouteRequirementSource =
      new ChatRuntimeDynamicWorkflowExecutionRouteRequirementSource(),
  ) {}

  assemble(input: PrepareDynamicWorkflowExecutionInput): Parameters<typeof DynamicWorkflowExecutionPreparationPlan.from>[0] {
    return DynamicWorkflowExecutionPreparationInputMaterial
      .from(input, this.routeRequirementSource)
      .planInput();
  }
}

export interface DynamicWorkflowExecutionPreparationAssembly {
  assemble(input: {
    readonly preparedExecution: DynamicWorkflowPreparedExecution;
  }): DynamicWorkflowExecutionPreparation;
}

export class DefaultDynamicWorkflowExecutionPreparationAssembler
implements DynamicWorkflowExecutionPreparationAssembly {
  assemble(input: {
    readonly preparedExecution: DynamicWorkflowPreparedExecution;
  }): DynamicWorkflowExecutionPreparation {
    return input.preparedExecution.snapshot();
  }
}

export function createPrepareDynamicWorkflowExecutionUseCase(
  deps: PrepareDynamicWorkflowExecutionDependencies = {},
): PrepareDynamicWorkflowExecution {
  const runner = new DynamicWorkflowExecutionPreparationRunner(
    deps.inputAssembler,
    deps.preparationAssembler,
  );

  return {
    conduct(input: PrepareDynamicWorkflowExecutionInput): DynamicWorkflowExecutionPreparation {
      return runner.prepare(input);
    },
  };
}

export class DynamicWorkflowExecutionPreparationRunner {
  constructor(
    private readonly inputAssembler: DynamicWorkflowExecutionPreparationInputAssembly =
      new DefaultDynamicWorkflowExecutionPreparationInputAssembler(),
    private readonly preparationAssembler: DynamicWorkflowExecutionPreparationAssembly =
      new DefaultDynamicWorkflowExecutionPreparationAssembler(),
  ) {}

  prepare(input: PrepareDynamicWorkflowExecutionInput): DynamicWorkflowExecutionPreparation {
    const preparedExecution = DynamicWorkflowExecutionPreparationPlan
      .from(this.inputAssembler.assemble(input))
      .preparedExecution();
    return this.preparationAssembler.assemble({ preparedExecution });
  }
}

export class DynamicWorkflowExecutionPreparationInputMaterial {
  private constructor(
    private readonly input: PrepareDynamicWorkflowExecutionInput,
    private readonly routeRequirementSource: DynamicWorkflowExecutionRouteRequirementSource,
  ) {}

  static from(
    input: PrepareDynamicWorkflowExecutionInput,
    routeRequirementSource: DynamicWorkflowExecutionRouteRequirementSource =
      new ChatRuntimeDynamicWorkflowExecutionRouteRequirementSource(),
  ): DynamicWorkflowExecutionPreparationInputMaterial {
    return new DynamicWorkflowExecutionPreparationInputMaterial(input, routeRequirementSource);
  }

  planInput(): Parameters<typeof DynamicWorkflowExecutionPreparationPlan.from>[0] {
    return {
      ...this.input,
      routeRequirement: this.routeRequirementSource.requirementFor(this.input),
    };
  }
}
