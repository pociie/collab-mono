import { harnessConfigInitialized, collaborationFlowConfigured } from '../../domain/index.js';
import type { ConfigureCollaborationFlow } from '../ports/inbound/configure-collaboration-flow.js';
import type { HarnessConfigRepository } from '../ports/outbound/repositories.js';

export const createConfigureCollaborationFlowUseCase = (
  repo: HarnessConfigRepository,
): ConfigureCollaborationFlow => ({
  conduct({ teamId, flow }) {
    const config = repo.findByTeam(teamId)
      ?? harnessConfigInitialized(`${teamId}-harness`, teamId);
    const updated = collaborationFlowConfigured(config, flow);
    repo.save(updated);
    return updated;
  },
});
