import type { WorkflowQualityProfile } from '../../../domain/quality/workflow-quality-profile.js';
import type { WorkflowQualityProfileRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryWorkflowQualityProfileRepository implements WorkflowQualityProfileRepository {
  private readonly store = new Map<string, WorkflowQualityProfile>();

  findByDeclaration(declarationId: string): WorkflowQualityProfile | undefined {
    return this.store.get(declarationId);
  }

  findAll(): WorkflowQualityProfile[] {
    return [...this.store.values()];
  }

  save(profile: WorkflowQualityProfile): void {
    this.store.set(profile.declarationId, profile);
  }
}
