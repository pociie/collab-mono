import {
  AutoApplyImprovementSelection,
  type AutoApplyImprovementSelectionOutcome,
  type HarnessQualityDashboard,
  HarnessDashboardRecentImprovements,
  type ImprovementPolicy,
  type WorkflowQualityProfile,
  defaultImprovementPolicy,
} from '../../domain/quality/index.js';
import type { AutoApplyImprovement, AutoApplyOutcome } from '../ports/inbound/auto-apply-improvement.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
} from '../ports/outbound/repositories.js';
import { createApplyImprovementUseCase } from './apply-improvement-use-case.js';
import type { ApplyImprovement } from '../ports/inbound/apply-improvement.js';
import type {
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';
import type { EventPublisher } from '../ports/outbound/event-publisher.js';
import {
  type RuntimeClock,
  SystemRuntimeClock,
} from '../runtime-clock.js';

export interface AutoApplyQualityProfileSource {
  findByDeclaration(declarationId: string): WorkflowQualityProfile | undefined;
}

export interface AutoApplyDashboardSource {
  find(): HarnessQualityDashboard | undefined;
}

export interface AutoApplyImprovementSelectionAssembly {
  assemble(input: {
    readonly profile?: WorkflowQualityProfile;
    readonly dashboard?: HarnessQualityDashboard;
    readonly policy: ImprovementPolicy;
    readonly evaluatedAt: Date;
  }): AutoApplyImprovementSelection;
}

export class DefaultAutoApplyImprovementSelectionAssembler implements AutoApplyImprovementSelectionAssembly {
  assemble(input: {
    readonly profile?: WorkflowQualityProfile;
    readonly dashboard?: HarnessQualityDashboard;
    readonly policy: ImprovementPolicy;
    readonly evaluatedAt: Date;
  }): AutoApplyImprovementSelection {
    return AutoApplyImprovementSelection.fromOptionalProfile({
      profile: input.profile,
      recentImprovements: HarnessDashboardRecentImprovements
        .fromDashboard(input.dashboard)
        .records(),
      policy: input.policy,
      evaluatedAt: input.evaluatedAt,
    });
  }
}

export interface AutoApplyImprovementOutcomeAssembly {
  assemble(input: {
    readonly selection: AutoApplyImprovementSelectionOutcome;
  }): AutoApplyOutcome;
}

export class DefaultAutoApplyImprovementOutcomeAssembler implements AutoApplyImprovementOutcomeAssembly {
  assemble(input: {
    readonly selection: AutoApplyImprovementSelectionOutcome;
  }): AutoApplyOutcome {
    return {
      applied: [...input.selection.appliedProposalIds()],
      skipped: [...input.selection.skippedProposalIds()],
    } satisfies AutoApplyOutcome;
  }
}

export interface AutoApplyImprovementRunnerDependencies {
  readonly profileSource: AutoApplyQualityProfileSource;
  readonly dashboardSource: AutoApplyDashboardSource;
  readonly applyUseCase: ApplyImprovement;
  readonly selectionAssembler?: AutoApplyImprovementSelectionAssembly;
  readonly outcomeAssembler?: AutoApplyImprovementOutcomeAssembly;
  readonly clock?: RuntimeClock;
}

export class AutoApplyImprovementRunner {
  private readonly selectionAssembler: AutoApplyImprovementSelectionAssembly;
  private readonly outcomeAssembler: AutoApplyImprovementOutcomeAssembly;
  private readonly clock: RuntimeClock;

  constructor(private readonly dependencies: AutoApplyImprovementRunnerDependencies) {
    this.selectionAssembler =
      dependencies.selectionAssembler ?? new DefaultAutoApplyImprovementSelectionAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultAutoApplyImprovementOutcomeAssembler();
    this.clock = dependencies.clock ?? new SystemRuntimeClock();
  }

  applyForDeclaration(declarationId: string): AutoApplyOutcome {
    const selection = this.selectionAssembler.assemble({
      profile: this.dependencies.profileSource.findByDeclaration(declarationId),
      dashboard: this.dependencies.dashboardSource.find(),
      policy: defaultImprovementPolicy,
      evaluatedAt: this.clock.now(),
    }).selection();

    this.applyProposalIds(selection.appliedProposalIds());

    return this.outcomeAssembler.assemble({ selection });
  }

  private applyProposalIds(proposalIds: readonly string[]): void {
    for (const proposalId of proposalIds) {
      this.dependencies.applyUseCase.conduct({ proposalId });
    }
  }
}

export const createAutoApplyImprovementUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  dashboardRepo: HarnessQualityDashboardRepository,
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
  eventPublisher?: EventPublisher,
  dependencies?: {
    readonly applyUseCase?: ApplyImprovement;
    readonly selectionAssembler?: AutoApplyImprovementSelectionAssembly;
    readonly outcomeAssembler?: AutoApplyImprovementOutcomeAssembly;
    readonly clock?: RuntimeClock;
  },
): AutoApplyImprovement => {
  const applyUseCase = dependencies?.applyUseCase ?? createApplyImprovementUseCase(
    profileRepo, dashboardRepo, agentRepo, declRepo, eventPublisher,
  );
  const runner = new AutoApplyImprovementRunner({
    profileSource: profileRepo,
    dashboardSource: dashboardRepo,
    applyUseCase,
    selectionAssembler: dependencies?.selectionAssembler,
    outcomeAssembler: dependencies?.outcomeAssembler,
    clock: dependencies?.clock,
  });

  return {
    async conduct({ declarationId }) {
      return runner.applyForDeclaration(declarationId);
    },
  };
};
