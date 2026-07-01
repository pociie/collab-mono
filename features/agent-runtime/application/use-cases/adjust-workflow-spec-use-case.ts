import { flowSpecAdjusted, type WorkflowDeclaration } from '../../domain/workflow-declaration/index.js';
import type { AdjustWorkflowSpec, AdjustWorkflowSpecOutcome } from '../ports/inbound/adjust-workflow-spec.js';
import type { WorkflowDeclarationRepository } from '../ports/outbound/repositories.js';
import {
  RequiredWorkflowDeclaration,
  type WorkflowDeclarationRequirement,
} from './workflow-declaration-requirement.js';

type AdjustWorkflowSpecInput = Parameters<AdjustWorkflowSpec['conduct']>[0];

export interface WorkflowSpecAdjustmentAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
    readonly spec: AdjustWorkflowSpecInput['spec'];
  }): WorkflowDeclaration;
}

export class DefaultWorkflowSpecAdjustmentAssembler implements WorkflowSpecAdjustmentAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
    readonly spec: AdjustWorkflowSpecInput['spec'];
  }): WorkflowDeclaration {
    return flowSpecAdjusted(input.declaration, input.spec);
  }
}

export interface WorkflowSpecAdjustmentOutcomeAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): AdjustWorkflowSpecOutcome;
}

export class DefaultWorkflowSpecAdjustmentOutcomeAssembler implements WorkflowSpecAdjustmentOutcomeAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): AdjustWorkflowSpecOutcome {
    return { declarationId: input.declaration.id } satisfies AdjustWorkflowSpecOutcome;
  }
}

export const createAdjustWorkflowSpecUseCase = (
  repo: WorkflowDeclarationRepository,
): AdjustWorkflowSpec => {
  const runner = new WorkflowSpecAdjustmentRunner(
    repo,
    new RequiredWorkflowDeclaration(repo),
  );

  return {
    conduct(input) {
      return runner.adjust(input);
    },
  };
};

export class WorkflowSpecAdjustmentRunner {
  private readonly adjustmentAssembler: WorkflowSpecAdjustmentAssembly;
  private readonly outcomeAssembler: WorkflowSpecAdjustmentOutcomeAssembly;

  constructor(
    private readonly repo: WorkflowDeclarationRepository,
    private readonly declarationRequirement: WorkflowDeclarationRequirement,
    private readonly dependencies: {
      readonly adjustmentAssembler?: WorkflowSpecAdjustmentAssembly;
      readonly outcomeAssembler?: WorkflowSpecAdjustmentOutcomeAssembly;
    } = {},
  ) {
    this.adjustmentAssembler =
      dependencies.adjustmentAssembler ?? new DefaultWorkflowSpecAdjustmentAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultWorkflowSpecAdjustmentOutcomeAssembler();
  }

  adjust(input: AdjustWorkflowSpecInput): AdjustWorkflowSpecOutcome {
    const { declarationId, spec } = input;
    const declaration = this.declarationRequirement.find(declarationId);
    const adjusted = this.adjustmentAssembler.assemble({ declaration, spec });
    this.repo.save(adjusted);
    return this.outcomeAssembler.assemble({ declaration: adjusted });
  }
}
