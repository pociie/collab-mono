import { flowPolicyAdjusted } from '../../domain/index.js';
import type { AdjustWorkflowPolicy, AdjustWorkflowPolicyOutcome } from '../ports/inbound/adjust-workflow-policy.js';
import type { WorkflowDeclarationRepository } from '../ports/outbound/repositories.js';

export const createAdjustWorkflowPolicyUseCase = (
  repo: WorkflowDeclarationRepository,
): AdjustWorkflowPolicy => ({
  conduct({ declarationId, policy }) {
    const decl = repo.findById(declarationId);
    if (!decl) throw new Error(`WorkflowDeclaration not found: ${declarationId}`);
    repo.save(flowPolicyAdjusted(decl, policy));
    return { declarationId } satisfies AdjustWorkflowPolicyOutcome;
  },
});
