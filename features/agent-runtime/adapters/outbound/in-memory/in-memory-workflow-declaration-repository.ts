import type { WorkflowDeclaration } from '../../../domain/workflow-declaration/workflow-declaration.js';
import type { WorkflowDeclarationRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryWorkflowDeclarationRepository implements WorkflowDeclarationRepository {
  private readonly store = new Map<string, WorkflowDeclaration>();

  findById(id: string): WorkflowDeclaration | undefined {
    return this.store.get(id);
  }

  findAll(): WorkflowDeclaration[] {
    return [...this.store.values()];
  }

  save(decl: WorkflowDeclaration): void {
    this.store.set(decl.id, decl);
  }
}
