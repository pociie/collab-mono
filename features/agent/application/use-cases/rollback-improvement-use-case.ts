import {
  improvementRejected,
  instructionOverridden,
} from '../../domain/index.js';
import type { RollbackImprovement, RollbackOutcome } from '../ports/inbound/rollback-improvement.js';
import type {
  HarnessQualityDashboardRepository,
  WorkflowQualityProfileRepository,
  AgentDefinitionRepository,
  WorkflowDeclarationRepository,
} from '../ports/outbound/repositories.js';

export const createRollbackImprovementUseCase = (
  dashboardRepo: HarnessQualityDashboardRepository,
  profileRepo: WorkflowQualityProfileRepository,
  agentRepo: AgentDefinitionRepository,
  declRepo: WorkflowDeclarationRepository,
): RollbackImprovement => ({
  conduct({ appliedImprovementId }) {
    const dashboard = dashboardRepo.find();
    if (!dashboard) return { rolledBack: false } satisfies RollbackOutcome;

    const record = dashboard.recentImprovements.find(a => a.id === appliedImprovementId);
    if (!record) return { rolledBack: false } satisfies RollbackOutcome;

    // 스냅샷 복원
    if (record.rollbackSnapshot.declarationSnapshot) {
      declRepo.save(record.rollbackSnapshot.declarationSnapshot);
    }
    if (record.rollbackSnapshot.agentSnapshot) {
      agentRepo.save(record.rollbackSnapshot.agentSnapshot);
    }

    // proposal status → rejected
    const allProfiles = profileRepo.findAll();
    for (const profile of allProfiles) {
      const proposal = profile.proposals.find(p => p.id === record.proposalId);
      if (proposal) {
        const rejected = improvementRejected(proposal);
        profileRepo.save({
          ...profile,
          proposals: profile.proposals.map(p => p.id === rejected.id ? rejected : p),
        });
        break;
      }
    }

    return { rolledBack: true } satisfies RollbackOutcome;
  },
});
