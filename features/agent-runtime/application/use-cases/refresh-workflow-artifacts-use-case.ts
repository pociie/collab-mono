import {
  flowArtifactsRefreshed,
  type WorkflowDeclaration,
} from '../../domain/workflow-declaration/index.js';
import type { WorkflowDeclarationRepository } from '../ports/outbound/repositories.js';
import {
  RequiredWorkflowDeclaration,
  type WorkflowDeclarationRequirement,
} from './workflow-declaration-requirement.js';

export const createRefreshWorkflowArtifactsUseCase = (
  repo: WorkflowDeclarationRepository,
  dependencies: {
    readonly refreshAssembler?: WorkflowArtifactRefreshAssembly;
    readonly outcomeAssembler?: WorkflowArtifactRefreshOutcomeAssembly;
  } = {},
) => {
  const runner = new WorkflowArtifactRefreshRunner(
    repo,
    new RequiredWorkflowDeclaration(repo),
    dependencies.refreshAssembler,
    dependencies.outcomeAssembler,
  );

  return {
    conduct({ declarationId }: { declarationId: string }): { declarationId: string } {
      return runner.refresh(declarationId);
    },
  };
};

export interface WorkflowArtifactRefreshAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): WorkflowDeclaration;
}

export class DefaultWorkflowArtifactRefreshAssembler implements WorkflowArtifactRefreshAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): WorkflowDeclaration {
    return flowArtifactsRefreshed(input.declaration);
  }
}

export interface WorkflowArtifactRefreshOutcomeAssembly {
  assemble(input: {
    readonly declarationId: string;
  }): { declarationId: string };
}

export class DefaultWorkflowArtifactRefreshOutcomeAssembler
implements WorkflowArtifactRefreshOutcomeAssembly {
  assemble(input: {
    readonly declarationId: string;
  }): { declarationId: string } {
    return { declarationId: input.declarationId };
  }
}

export class WorkflowArtifactRefreshRunner {
  constructor(
    private readonly repo: WorkflowDeclarationRepository,
    private readonly declarationRequirement: WorkflowDeclarationRequirement,
    private readonly refreshAssembler: WorkflowArtifactRefreshAssembly =
      new DefaultWorkflowArtifactRefreshAssembler(),
    private readonly outcomeAssembler: WorkflowArtifactRefreshOutcomeAssembly =
      new DefaultWorkflowArtifactRefreshOutcomeAssembler(),
  ) {}

  refresh(declarationId: string): { declarationId: string } {
    const declaration = this.declarationRequirement.find(declarationId);
    this.repo.save(this.refreshAssembler.assemble({ declaration }));
    return this.outcomeAssembler.assemble({ declarationId });
  }
}
