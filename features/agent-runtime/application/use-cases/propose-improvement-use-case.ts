import { proposeImprovements } from '../../domain/index.js';
import type { ProposeImprovement, ImprovementProposalOutcome } from '../ports/inbound/propose-improvement.js';
import type {
  WorkflowQualityProfileRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';

export const createProposeImprovementUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  declRepo: WorkflowDeclarationRepository,
): ProposeImprovement => ({
  conduct({ declarationId }) {
    const profile = profileRepo.findByDeclaration(declarationId);
    if (!profile) throw new Error(`QualityProfile not found: ${declarationId}`);

    const decl = declRepo.findById(declarationId);
    if (!decl) throw new Error(`WorkflowDeclaration not found: ${declarationId}`);

    const updated = proposeImprovements(profile, decl);
    profileRepo.save(updated);

    const newProposals = updated.proposals.filter(
      p => !profile.proposals.find(existing => existing.id === p.id),
    );
    return { proposals: newProposals } satisfies ImprovementProposalOutcome;
  },
});
