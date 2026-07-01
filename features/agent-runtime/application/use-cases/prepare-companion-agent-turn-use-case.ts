import type {
  CompanionAgentTurnPreparation,
  PrepareCompanionAgentTurn,
  PrepareCompanionAgentTurnInput,
} from '../ports/inbound/prepare-companion-agent-turn.js';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '../runtime-filesystem-sandbox.js';
import type {
  WorkflowAIToolPolicy,
} from '../ports/outbound/workflow-ai-client.js';
import {
  type CompanionAgentPreparedTurn,
  CompanionAgentTurnPreparationPlan,
} from '../../domain/runtime-session/index.js';

export type CompanionAgentTurnPlan =
  CompanionAgentTurnPreparationPlan<WorkflowAIToolPolicy, RuntimeFilesystemSandboxPolicy>;

export type PreparedCompanionAgentTurn =
  CompanionAgentPreparedTurn<WorkflowAIToolPolicy, RuntimeFilesystemSandboxPolicy>;

export interface CompanionAgentTurnPlanAssembly {
  assemble(input: PrepareCompanionAgentTurnInput): CompanionAgentTurnPlan;
}

export class DefaultCompanionAgentTurnPlanAssembler implements CompanionAgentTurnPlanAssembly {
  assemble(input: PrepareCompanionAgentTurnInput): CompanionAgentTurnPlan {
    return CompanionAgentTurnPreparationPlan.from(input);
  }
}

export interface CompanionAgentTurnPreparationAssembly {
  assemble(input: {
    readonly preparedTurn: PreparedCompanionAgentTurn;
  }): CompanionAgentTurnPreparation;
}

export class DefaultCompanionAgentTurnPreparationAssembler
implements CompanionAgentTurnPreparationAssembly {
  assemble(input: {
    readonly preparedTurn: PreparedCompanionAgentTurn;
  }): CompanionAgentTurnPreparation {
    return input.preparedTurn.snapshot();
  }
}

export class CompanionAgentTurnPreparationRunner {
  constructor(
    private readonly planAssembler: CompanionAgentTurnPlanAssembly =
      new DefaultCompanionAgentTurnPlanAssembler(),
    private readonly preparationAssembler: CompanionAgentTurnPreparationAssembly =
      new DefaultCompanionAgentTurnPreparationAssembler(),
  ) {}

  prepare(input: PrepareCompanionAgentTurnInput): CompanionAgentTurnPreparation {
    const plan = this.planAssembler.assemble(input);
    return this.preparationAssembler.assemble({
      preparedTurn: plan.preparedTurn(),
    });
  }
}

export interface PrepareCompanionAgentTurnUseCaseDependencies {
  readonly planAssembler?: CompanionAgentTurnPlanAssembly;
  readonly preparationAssembler?: CompanionAgentTurnPreparationAssembly;
}

export function createPrepareCompanionAgentTurnUseCase(
  dependencies: PrepareCompanionAgentTurnUseCaseDependencies = {},
): PrepareCompanionAgentTurn {
  const runner = new CompanionAgentTurnPreparationRunner(
    dependencies.planAssembler,
    dependencies.preparationAssembler,
  );

  return {
    conduct(input: PrepareCompanionAgentTurnInput): CompanionAgentTurnPreparation {
      return runner.prepare(input);
    },
  };
}
