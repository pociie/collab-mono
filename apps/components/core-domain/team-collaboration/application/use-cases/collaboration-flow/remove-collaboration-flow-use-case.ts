import { collaborationFlowRemoved } from '../../../domain/harness/harness-config.js';
import type { RemoveCollaborationFlow } from '../../ports/inbound/remove-collaboration-flow.js';
import type { HarnessConfigRepository } from '../../ports/outbound/repositories.js';

export class HarnessConfigNotFoundError extends Error {
  constructor(teamId: string) {
    super(`Harness config not found for team: ${teamId}`);
    this.name = 'HarnessConfigNotFoundError';
  }
}

export const createRemoveCollaborationFlowUseCase = (
  repo: HarnessConfigRepository,
): RemoveCollaborationFlow => ({
  conduct({ teamId, flowId }) {
    const config = repo.findByTeam(teamId);
    if (!config) throw new HarnessConfigNotFoundError(teamId);
    const updated = collaborationFlowRemoved(config, flowId);
    repo.save(updated);
    return updated;
  },
});
