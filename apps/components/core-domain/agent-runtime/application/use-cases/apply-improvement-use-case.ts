import {
  QualityProfileProposalIndex,
  type QualityProfileProposalSelection,
  type HarnessQualityDashboard,
  type WorkflowQualityProfile,
} from '../../domain/quality/index.js';
import {
  HarnessDashboardImprovementRecording,
} from '../../domain/quality/index.js';
import type {
  AgentDefinition,
} from '../../domain/agent-definition/index.js';
import type {
  WorkflowDeclaration,
} from '../../domain/workflow-declaration/index.js';
import type { ApplyImprovement, ApplyImprovementOutcome } from '../ports/inbound/apply-improvement.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';
import {
  AppliedImprovementApplicationMaterial,
  AppliedImprovementAcceptance,
  type AppliedImprovementPlan,
} from '../../domain/quality/index.js';
import type { EventPublisher } from '../ports/outbound/event-publisher.js';
import {
  SystemRuntimeClock,
  type RuntimeClock,
} from '../runtime-clock.js';

export interface AppliedImprovementProfileCollection {
  findAll(): readonly WorkflowQualityProfile[];
}

export interface AppliedImprovementProposalRequirement {
  require(input: {
    readonly profiles: readonly WorkflowQualityProfile[];
    readonly proposalId: string;
  }): QualityProfileProposalSelection;
}

export class IndexedAppliedImprovementProposalRequirement implements AppliedImprovementProposalRequirement {
  require(input: {
    readonly profiles: readonly WorkflowQualityProfile[];
    readonly proposalId: string;
  }): QualityProfileProposalSelection {
    return QualityProfileProposalIndex
      .from(input.profiles)
      .find(input.proposalId)
      .selection();
  }
}

export interface AppliedImprovementDashboardSource {
  find(): HarnessQualityDashboard | undefined;
}

export interface AppliedImprovementDeclarationSource {
  findById(id: string): WorkflowDeclaration | undefined;
}

export interface AppliedImprovementAgentSource {
  findById(id: string): AgentDefinition | undefined;
}

export interface AppliedImprovementProfileWriter {
  save(profile: WorkflowQualityProfile): void;
}

export interface AppliedImprovementDashboardWriter {
  save(dashboard: HarnessQualityDashboard): void;
}

export interface AppliedImprovementDeclarationWriter {
  save(declaration: WorkflowDeclaration): void;
}

export interface AppliedImprovementAgentWriter {
  save(agent: AgentDefinition): void;
}

export class NoopAppliedImprovementEventPublisher implements EventPublisher {
  publish(): void {}
}

export interface AppliedImprovementTargetResolution {
  readonly declaration?: WorkflowDeclaration;
  readonly agent?: AgentDefinition;
}

export interface AppliedImprovementTargetResolver {
  resolve(input: {
    readonly plan: AppliedImprovementPlan;
    readonly declarationSource: AppliedImprovementDeclarationSource;
    readonly agentSource: AppliedImprovementAgentSource;
  }): AppliedImprovementTargetResolution;
}

export class DefaultAppliedImprovementTargetResolver implements AppliedImprovementTargetResolver {
  resolve(input: {
    readonly plan: AppliedImprovementPlan;
    readonly declarationSource: AppliedImprovementDeclarationSource;
    readonly agentSource: AppliedImprovementAgentSource;
  }): AppliedImprovementTargetResolution {
    const resolution = input.plan.targetResolution();
    const declarationId = resolution.declarationId();
    const declaration = declarationId
      ? input.declarationSource.findById(declarationId)
      : undefined;

    const agentId = resolution.agentId();
    const agent = agentId
      ? input.agentSource.findById(agentId)
      : undefined;

    return { declaration, agent };
  }
}

export interface AppliedImprovementOutcomeAssembly {
  assemble(input: {
    readonly appliedImprovementId: string;
  }): ApplyImprovementOutcome;
}

export class DefaultAppliedImprovementOutcomeAssembler implements AppliedImprovementOutcomeAssembly {
  assemble(input: {
    readonly appliedImprovementId: string;
  }): ApplyImprovementOutcome {
    return { appliedImprovementId: input.appliedImprovementId } satisfies ApplyImprovementOutcome;
  }
}

export class AppliedImprovementApplicationWriter {
  private readonly eventPublisher: EventPublisher;

  constructor(private readonly dependencies: {
    readonly profileWriter: AppliedImprovementProfileWriter;
    readonly dashboardWriter: AppliedImprovementDashboardWriter;
    readonly agentWriter: AppliedImprovementAgentWriter;
    readonly declarationWriter: AppliedImprovementDeclarationWriter;
    readonly eventPublisher?: EventPublisher;
  }) {
    this.eventPublisher =
      dependencies.eventPublisher ?? new NoopAppliedImprovementEventPublisher();
  }

  recordApplication(input: {
    readonly application: AppliedImprovementApplicationMaterial;
    readonly dashboardRecording: HarnessDashboardImprovementRecording;
  }): void {
    this.saveWorkflowDeclarations(input.application);
    this.saveAgentDefinitions(input.application);
    this.saveQualityProfiles(input.application);
    this.saveDashboardUpdates(input.dashboardRecording);
    this.publishWorkflowEvents(input.application);
  }

  private saveWorkflowDeclarations(application: AppliedImprovementApplicationMaterial): void {
    for (const declaration of application.workflowDeclarationUpdates()) {
      this.dependencies.declarationWriter.save(declaration);
    }
  }

  private saveAgentDefinitions(application: AppliedImprovementApplicationMaterial): void {
    for (const agent of application.agentDefinitionUpdates()) {
      this.dependencies.agentWriter.save(agent);
    }
  }

  private saveQualityProfiles(application: AppliedImprovementApplicationMaterial): void {
    for (const profileUpdate of application.qualityProfileUpdates()) {
      this.dependencies.profileWriter.save(profileUpdate);
    }
  }

  private saveDashboardUpdates(recording: HarnessDashboardImprovementRecording): void {
    for (const dashboardUpdate of recording.dashboardUpdates()) {
      this.dependencies.dashboardWriter.save(dashboardUpdate);
    }
  }

  private publishWorkflowEvents(application: AppliedImprovementApplicationMaterial): void {
    for (const event of application.workflowDeclarationImprovedEvents()) {
      this.eventPublisher.publish(event);
    }
  }
}

export const createApplyImprovementUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  dashboardRepo: HarnessQualityDashboardRepository,
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
  eventPublisher?: EventPublisher,
): ApplyImprovement => {
  const writer = new AppliedImprovementApplicationWriter({
    profileWriter: profileRepo,
    dashboardWriter: dashboardRepo,
    agentWriter: agentRepo,
    declarationWriter: declRepo,
    eventPublisher,
  });
  const runner = new AppliedImprovementApplicationRunner({
    profileCollection: profileRepo,
    dashboardSource: dashboardRepo,
    agentSource: agentRepo,
    declarationSource: declRepo,
    writer,
  });

  return {
    conduct({ proposalId }) {
      return runner.applyProposal(proposalId);
    },
  };
};

export class AppliedImprovementApplicationRunner {
  private readonly proposalRequirement: AppliedImprovementProposalRequirement;
  private readonly targetResolver: AppliedImprovementTargetResolver;
  private readonly outcomeAssembler: AppliedImprovementOutcomeAssembly;
  private readonly clock: RuntimeClock;

  constructor(private readonly dependencies: {
    readonly profileCollection: AppliedImprovementProfileCollection;
    readonly dashboardSource: AppliedImprovementDashboardSource;
    readonly agentSource: AppliedImprovementAgentSource;
    readonly declarationSource: AppliedImprovementDeclarationSource;
    readonly writer: AppliedImprovementApplicationWriter;
    readonly proposalRequirement?: AppliedImprovementProposalRequirement;
    readonly targetResolver?: AppliedImprovementTargetResolver;
    readonly outcomeAssembler?: AppliedImprovementOutcomeAssembly;
    readonly clock?: RuntimeClock;
  }) {
    this.proposalRequirement =
      dependencies.proposalRequirement ?? new IndexedAppliedImprovementProposalRequirement();
    this.targetResolver =
      dependencies.targetResolver ?? new DefaultAppliedImprovementTargetResolver();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultAppliedImprovementOutcomeAssembler();
    this.clock =
      dependencies.clock ?? new SystemRuntimeClock();
  }

  applyProposal(proposalId: string): ApplyImprovementOutcome {
    const profileSelection = this.proposalRequirement.require({
      profiles: this.dependencies.profileCollection.findAll(),
      proposalId,
    });

    const acceptance = AppliedImprovementAcceptance.accept({
      profile: profileSelection.profile(),
      proposalId,
      appliedAt: this.clock.now(),
    });
    const plan = acceptance.plan();
    const appliedId = plan.appliedId();
    const targets = this.targetResolver.resolve({
      plan,
      declarationSource: this.dependencies.declarationSource,
      agentSource: this.dependencies.agentSource,
    });

    const application = plan.applyToResolvedTargets({
      profile: acceptance.profile(),
      declaration: targets.declaration,
      agent: targets.agent,
    });
    const applicationMaterial = AppliedImprovementApplicationMaterial.from(application);

    const dashboardRecording = HarnessDashboardImprovementRecording.fromDashboard({
      dashboard: this.dependencies.dashboardSource.find(),
      appliedImprovement: applicationMaterial.appliedImprovement(),
    });
    this.dependencies.writer.recordApplication({
      application: applicationMaterial,
      dashboardRecording,
    });

    return this.outcomeAssembler.assemble({
      appliedImprovementId: appliedId,
    });
  }
}
