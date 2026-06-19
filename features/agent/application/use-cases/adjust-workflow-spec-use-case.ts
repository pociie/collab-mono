import { flowSpecAdjusted } from '../../domain/index.js';
import type { AdjustWorkflowSpec, AdjustWorkflowSpecOutcome } from '../ports/inbound/adjust-workflow-spec.js';
import type { WorkflowDeclarationRepository } from '../ports/outbound/repositories.js';

export const createAdjustWorkflowSpecUseCase = (
  repo: WorkflowDeclarationRepository,
): AdjustWorkflowSpec => ({
  conduct({ declarationId, spec }) {
    const decl = repo.findById(declarationId);
    if (!decl) throw new Error(`WorkflowDeclaration not found: ${declarationId}`);
    repo.save(flowSpecAdjusted(decl, spec));
    return { declarationId } satisfies AdjustWorkflowSpecOutcome;
  },
});
