import {
  QualityProfile,
  type QualityProfile as WorkflowQualityProfileRoot,
  type WorkflowQualityProfile,
} from '../../domain/quality/index.js';
import type { ProposeImprovement, ImprovementProposalOutcome } from '../ports/inbound/propose-improvement.js';
import type {
  WorkflowQualityProfileRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';
import {
  type QualityProfileRequirement,
  RequiredQualityProfile,
} from './quality-profile-requirement.js';
import {
  RequiredWorkflowDeclaration,
  type WorkflowDeclarationRequirement,
} from './workflow-declaration-requirement.js';

export interface QualityProfileWriter {
  save(profile: WorkflowQualityProfile): void;
}

export interface ImprovementProposalRunnerDependencies {
  readonly profileRequirement: QualityProfileRequirement;
  readonly declarationRequirement: WorkflowDeclarationRequirement;
  readonly profileWriter: QualityProfileWriter;
  readonly profileAssembler?: ImprovementProposalProfileAssembly;
  readonly outcomeAssembler?: ImprovementProposalOutcomeAssembly;
}

export interface ImprovementProposalProfileAssembly {
  assemble(input: {
    readonly profile: WorkflowQualityProfile;
  }): WorkflowQualityProfileRoot;
}

export class DefaultImprovementProposalProfileAssembler
implements ImprovementProposalProfileAssembly {
  assemble(input: {
    readonly profile: WorkflowQualityProfile;
  }): WorkflowQualityProfileRoot {
    return QualityProfile.rehydrate(input.profile);
  }
}

export interface ImprovementProposalOutcomeAssembly {
  assemble(input: {
    readonly profile: WorkflowQualityProfileRoot;
    readonly previousProfile: WorkflowQualityProfile;
  }): ImprovementProposalOutcome;
}

export class DefaultImprovementProposalOutcomeAssembler
implements ImprovementProposalOutcomeAssembly {
  assemble(input: {
    readonly profile: WorkflowQualityProfileRoot;
    readonly previousProfile: WorkflowQualityProfile;
  }): ImprovementProposalOutcome {
    const newProposals = input.profile
      .proposalChangesSince(input.previousProfile)
      .createdProposals();
    return { proposals: [...newProposals] };
  }
}

export const createProposeImprovementUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  declRepo: WorkflowDeclarationRepository,
  dependencies: {
    readonly profileAssembler?: ImprovementProposalProfileAssembly;
    readonly outcomeAssembler?: ImprovementProposalOutcomeAssembly;
  } = {},
): ProposeImprovement => {
  const runner = new ImprovementProposalRunner({
    profileRequirement: new RequiredQualityProfile(profileRepo),
    declarationRequirement: new RequiredWorkflowDeclaration(declRepo),
    profileWriter: profileRepo,
    profileAssembler: dependencies.profileAssembler,
    outcomeAssembler: dependencies.outcomeAssembler,
  });

  return {
    conduct({ declarationId }) {
      return runner.proposeForDeclaration(declarationId);
    },
  };
};

export class ImprovementProposalRunner {
  private readonly profileAssembler: ImprovementProposalProfileAssembly;
  private readonly outcomeAssembler: ImprovementProposalOutcomeAssembly;

  constructor(private readonly dependencies: ImprovementProposalRunnerDependencies) {
    this.profileAssembler =
      dependencies.profileAssembler ?? new DefaultImprovementProposalProfileAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultImprovementProposalOutcomeAssembler();
  }

  proposeForDeclaration(declarationId: string): ImprovementProposalOutcome {
    const profile = this.dependencies.profileRequirement.findByDeclaration(declarationId);
    const decl = this.dependencies.declarationRequirement.find(declarationId);

    const qualityProfile = this.profileAssembler.assemble({ profile });
    const previousProfile = qualityProfile.snapshot();

    qualityProfile.proposeImprovements(decl);
    this.dependencies.profileWriter.save(qualityProfile.snapshot());

    return this.outcomeAssembler.assemble({
      profile: qualityProfile,
      previousProfile,
    });
  }
}
