import {
  HarnessDashboardImprovementSelection,
  type HarnessQualityDashboard,
  type WorkflowQualityProfile,
} from '../../domain/quality/index.js';
import type {
  AgentDefinition,
} from '../../domain/agent-definition/index.js';
import type {
  WorkflowDeclaration,
} from '../../domain/workflow-declaration/index.js';
import type { RollbackImprovement, RollbackOutcome } from '../ports/inbound/rollback-improvement.js';
import type {
  HarnessQualityDashboardRepository,
  WorkflowQualityProfileRepository,
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';

export interface WorkflowDeclarationRestorationWriter {
  save(declaration: WorkflowDeclaration): void;
}

export interface AgentDefinitionRestorationWriter {
  save(agent: AgentDefinition): void;
}

export interface WorkflowQualityProfileRestorationWriter {
  save(profile: WorkflowQualityProfile): void;
}

export interface HarnessQualityDashboardSource {
  find(): HarnessQualityDashboard | undefined;
}

export interface WorkflowQualityProfileCollection {
  findAll(): readonly WorkflowQualityProfile[];
}

export interface ImprovementRollbackSelectionAssembly {
  assemble(input: {
    readonly dashboard?: HarnessQualityDashboard;
    readonly appliedImprovementId: string;
  }): HarnessDashboardImprovementSelection;
}

export class DefaultImprovementRollbackSelectionAssembler
implements ImprovementRollbackSelectionAssembly {
  assemble(input: {
    readonly dashboard?: HarnessQualityDashboard;
    readonly appliedImprovementId: string;
  }): HarnessDashboardImprovementSelection {
    return HarnessDashboardImprovementSelection.fromDashboard(input);
  }
}

export interface ImprovementRollbackOutcomeAssembly {
  assemble(input: {
    readonly rollback: ReturnType<HarnessDashboardImprovementSelection['rollbackRestoration']>;
  }): RollbackOutcome;
}

export class DefaultImprovementRollbackOutcomeAssembler implements ImprovementRollbackOutcomeAssembly {
  assemble(input: {
    readonly rollback: ReturnType<HarnessDashboardImprovementSelection['rollbackRestoration']>;
  }): RollbackOutcome {
    return { rolledBack: input.rollback.rolledBack() };
  }
}

export class ImprovementRollbackRestorationWriter {
  constructor(private readonly dependencies: {
    readonly profileWriter: WorkflowQualityProfileRestorationWriter;
    readonly agentWriter: AgentDefinitionRestorationWriter;
    readonly declarationWriter: WorkflowDeclarationRestorationWriter;
  }) {}

  restore(input: ReturnType<HarnessDashboardImprovementSelection['rollbackRestoration']>): void {
    this.restoreWorkflowDeclarations(input);
    this.restoreAgentDefinitions(input);
    this.restoreQualityProfiles(input);
  }

  private restoreWorkflowDeclarations(
    rollback: ReturnType<HarnessDashboardImprovementSelection['rollbackRestoration']>,
  ): void {
    for (const declarationSnapshot of rollback.workflowDeclarationRestorations()) {
      this.dependencies.declarationWriter.save(declarationSnapshot);
    }
  }

  private restoreAgentDefinitions(
    rollback: ReturnType<HarnessDashboardImprovementSelection['rollbackRestoration']>,
  ): void {
    for (const agentSnapshot of rollback.agentDefinitionRestorations()) {
      this.dependencies.agentWriter.save(agentSnapshot);
    }
  }

  private restoreQualityProfiles(
    rollback: ReturnType<HarnessDashboardImprovementSelection['rollbackRestoration']>,
  ): void {
    for (const updatedProfile of rollback.qualityProfileRestorations()) {
      this.dependencies.profileWriter.save(updatedProfile);
    }
  }
}

export const createRollbackImprovementUseCase = (
  dashboardRepo: HarnessQualityDashboardRepository,
  profileRepo: WorkflowQualityProfileRepository,
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
): RollbackImprovement => {
  const writer = new ImprovementRollbackRestorationWriter({
    profileWriter: profileRepo,
    agentWriter: agentRepo,
    declarationWriter: declRepo,
  });
  const runner = new ImprovementRollbackApplicationRunner({
    dashboardSource: dashboardRepo,
    profileCollection: profileRepo,
    writer,
  });

  return {
    conduct({ appliedImprovementId }) {
      return runner.rollback(appliedImprovementId);
    },
  };
};

export class ImprovementRollbackApplicationRunner {
  private readonly selectionAssembler: ImprovementRollbackSelectionAssembly;
  private readonly outcomeAssembler: ImprovementRollbackOutcomeAssembly;

  constructor(private readonly dependencies: {
    readonly dashboardSource: HarnessQualityDashboardSource;
    readonly profileCollection: WorkflowQualityProfileCollection;
    readonly writer: ImprovementRollbackRestorationWriter;
    readonly selectionAssembler?: ImprovementRollbackSelectionAssembly;
    readonly outcomeAssembler?: ImprovementRollbackOutcomeAssembly;
  }) {
    this.selectionAssembler =
      dependencies.selectionAssembler ?? new DefaultImprovementRollbackSelectionAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultImprovementRollbackOutcomeAssembler();
  }

  rollback(appliedImprovementId: string): RollbackOutcome {
    const selection = this.selectionAssembler.assemble({
      dashboard: this.dependencies.dashboardSource.find(),
      appliedImprovementId,
    });
    const rollback = selection.rollbackRestoration({
      profiles: this.dependencies.profileCollection.findAll(),
    });

    this.dependencies.writer.restore(rollback);

    return this.outcomeAssembler.assemble({ rollback });
  }
}
