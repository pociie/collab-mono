import type {
  WorkflowDeclaration,
} from '../../domain/workflow-declaration/index.js';
import {
  WorkflowDeclarationPresence,
} from '../../domain/workflow-declaration/index.js';
import type {
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';

export interface WorkflowDeclarationRequirement {
  find(declarationId: string): WorkflowDeclaration;
}

export class RequiredWorkflowDeclaration implements WorkflowDeclarationRequirement {
  constructor(private readonly repo: WorkflowDeclarationRepository) {}

  find(declarationId: string): WorkflowDeclaration {
    return WorkflowDeclarationPresence.from({
      declarationId,
      declaration: this.repo.findById(declarationId),
    }).declaration();
  }
}
