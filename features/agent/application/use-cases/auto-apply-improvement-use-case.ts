import { autoApplyEligible, defaultImprovementPolicy } from '../../domain/index.js';
import type { AutoApplyImprovement, AutoApplyOutcome } from '../ports/inbound/auto-apply-improvement.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
} from '../ports/outbound/repositories.js';
import { createApplyImprovementUseCase } from './apply-improvement-use-case.js';
import type {
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';
import type { EventPublisher } from '../ports/outbound/event-publisher.js';

export const createAutoApplyImprovementUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  dashboardRepo: HarnessQualityDashboardRepository,
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
  eventPublisher?: EventPublisher,
): AutoApplyImprovement => ({
  async conduct({ declarationId }) {
    const profile = profileRepo.findByDeclaration(declarationId);
    if (!profile) return { applied: [], skipped: [] } satisfies AutoApplyOutcome;

    const dashboard = dashboardRepo.find();
    const appliedToday = dashboard?.recentImprovements.filter(a => {
      const today = new Date();
      return a.appliedAt.toDateString() === today.toDateString();
    }) ?? [];

    const lastAppliedAt = appliedToday.length > 0
      ? appliedToday[0].appliedAt
      : null;

    const applyUseCase = createApplyImprovementUseCase(
      profileRepo, dashboardRepo, agentRepo, declRepo, eventPublisher,
    );

    const applied: string[] = [];
    const skipped: string[] = [];

    const pending = profile.proposals.filter(p => p.status === 'pending');

    for (const proposal of pending) {
      if (autoApplyEligible(proposal, defaultImprovementPolicy, appliedToday.length, lastAppliedAt)) {
        applyUseCase.conduct({ proposalId: proposal.id });
        applied.push(proposal.id);
      } else {
        skipped.push(proposal.id);
      }
    }

    return { applied, skipped } satisfies AutoApplyOutcome;
  },
});
