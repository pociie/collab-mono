import { flowArtifactsRefreshed } from '../../domain/index.js';
import type { WorkflowDeclarationRepository } from '../ports/outbound/repositories.js';

export const createRefreshWorkflowArtifactsUseCase = (
  repo: WorkflowDeclarationRepository,
) => ({
  conduct({ declarationId }: { declarationId: string }): { declarationId: string } {
    const decl = repo.findById(declarationId);
    if (!decl) throw new Error(`WorkflowDeclaration not found: ${declarationId}`);
    repo.save(flowArtifactsRefreshed(decl));
    return { declarationId };
  },
});
