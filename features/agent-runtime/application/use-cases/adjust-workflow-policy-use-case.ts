import { flowPolicyAdjusted, type WorkflowDeclaration } from '../../domain/workflow-declaration/index.js';
import type { AdjustWorkflowPolicy, AdjustWorkflowPolicyOutcome } from '../ports/inbound/adjust-workflow-policy.js';
import type { WorkflowDeclarationRepository } from '../ports/outbound/repositories.js';
import {
  RequiredWorkflowDeclaration,
  type WorkflowDeclarationRequirement,
} from './workflow-declaration-requirement.js';

type AdjustWorkflowPolicyInput = Parameters<AdjustWorkflowPolicy['conduct']>[0];

export interface WorkflowPolicyAdjustmentAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
    readonly policy: AdjustWorkflowPolicyInput['policy'];
  }): WorkflowDeclaration;
}

export class DefaultWorkflowPolicyAdjustmentAssembler implements WorkflowPolicyAdjustmentAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
    readonly policy: AdjustWorkflowPolicyInput['policy'];
  }): WorkflowDeclaration {
    return flowPolicyAdjusted(input.declaration, input.policy);
  }
}

export interface WorkflowPolicyAdjustmentOutcomeAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): AdjustWorkflowPolicyOutcome;
}

export class DefaultWorkflowPolicyAdjustmentOutcomeAssembler implements WorkflowPolicyAdjustmentOutcomeAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): AdjustWorkflowPolicyOutcome {
    return { declarationId: input.declaration.id } satisfies AdjustWorkflowPolicyOutcome;
  }
}

export const createAdjustWorkflowPolicyUseCase = (
  repo: WorkflowDeclarationRepository,
): AdjustWorkflowPolicy => {
  const runner = new WorkflowPolicyAdjustmentRunner(
    repo,
    new RequiredWorkflowDeclaration(repo),
  );

  return {
    conduct(input) {
      return runner.adjust(input);
    },
  };
};

export class WorkflowPolicyAdjustmentRunner {
  private readonly adjustmentAssembler: WorkflowPolicyAdjustmentAssembly;
  private readonly outcomeAssembler: WorkflowPolicyAdjustmentOutcomeAssembly;

  constructor(
    private readonly repo: WorkflowDeclarationRepository,
    private readonly declarationRequirement: WorkflowDeclarationRequirement,
    private readonly dependencies: {
      readonly adjustmentAssembler?: WorkflowPolicyAdjustmentAssembly;
      readonly outcomeAssembler?: WorkflowPolicyAdjustmentOutcomeAssembly;
    } = {},
  ) {
    this.adjustmentAssembler =
      dependencies.adjustmentAssembler ?? new DefaultWorkflowPolicyAdjustmentAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultWorkflowPolicyAdjustmentOutcomeAssembler();
  }

  adjust(input: AdjustWorkflowPolicyInput): AdjustWorkflowPolicyOutcome {
    const { declarationId, policy } = input;
    const declaration = this.declarationRequirement.find(declarationId);
    const adjusted = this.adjustmentAssembler.assemble({ declaration, policy });
    this.repo.save(adjusted);
    return this.outcomeAssembler.assemble({ declaration: adjusted });
  }
}
