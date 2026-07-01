import {
  WorkflowDeclarationDraft,
  type WorkflowDeclaration,
} from '../../domain/workflow-declaration/index.js';
import type { DeclareWorkflow, WorkflowDeclarationOutcome } from '../ports/inbound/declare-workflow.js';
import type {
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';
import {
  type AgentDefinitionRequirement,
  RequiredAgentDefinition,
} from './agent-definition-requirement.js';

export interface WorkflowDeclarationWriter {
  save(declaration: WorkflowDeclaration): void;
}

type DeclareWorkflowInput = Parameters<DeclareWorkflow['conduct']>[0];

export interface WorkflowDeclarationAssembly {
  assemble(input: DeclareWorkflowInput): WorkflowDeclaration;
}

export class DefaultWorkflowDeclarationAssembler implements WorkflowDeclarationAssembly {
  assemble(input: DeclareWorkflowInput): WorkflowDeclaration {
    return WorkflowDeclarationDraft.from(input).declaration();
  }
}

export interface WorkflowDeclarationOutcomeAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): WorkflowDeclarationOutcome;
}

export class DefaultWorkflowDeclarationOutcomeAssembler implements WorkflowDeclarationOutcomeAssembly {
  assemble(input: {
    readonly declaration: WorkflowDeclaration;
  }): WorkflowDeclarationOutcome {
    return { declarationId: input.declaration.id } satisfies WorkflowDeclarationOutcome;
  }
}

export interface WorkflowDeclarationRunnerDependencies {
  readonly agentRequirement: AgentDefinitionRequirement;
  readonly declarationWriter: WorkflowDeclarationWriter;
  readonly declarationAssembler?: WorkflowDeclarationAssembly;
  readonly outcomeAssembler?: WorkflowDeclarationOutcomeAssembly;
}

export const createDeclareWorkflowUseCase = (
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
): DeclareWorkflow => {
  const runner = new WorkflowDeclarationRunner({
    agentRequirement: new RequiredAgentDefinition(agentRepo),
    declarationWriter: declRepo,
  });

  return {
    conduct(input) {
      return runner.declare(input);
    },
  };
};

export class WorkflowDeclarationRunner {
  private readonly declarationAssembler: WorkflowDeclarationAssembly;
  private readonly outcomeAssembler: WorkflowDeclarationOutcomeAssembly;

  constructor(private readonly dependencies: WorkflowDeclarationRunnerDependencies) {
    this.declarationAssembler =
      dependencies.declarationAssembler ?? new DefaultWorkflowDeclarationAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultWorkflowDeclarationOutcomeAssembler();
  }

  declare(input: DeclareWorkflowInput): WorkflowDeclarationOutcome {
    this.dependencies.agentRequirement.find(input.fromAgentId);
    this.dependencies.agentRequirement.find(input.toAgentId);

    const declaration = this.declarationAssembler.assemble(input);
    this.dependencies.declarationWriter.save(declaration);
    return this.outcomeAssembler.assemble({ declaration });
  }
}
