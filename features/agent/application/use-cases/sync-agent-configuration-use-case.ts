import { resolvedInstructions, instructionOverridden } from '../../domain/index.js';
import type { SyncAgentConfiguration, SyncOutcome } from '../ports/inbound/sync-agent-configuration.js';
import type { AgentDefinitionRepository } from '../ports/outbound/repositories.js';

export const createSyncAgentConfigurationUseCase = (
  repo: AgentDefinitionRepository,
): SyncAgentConfiguration => ({
  conduct({ baseAgentId }) {
    const base = repo.findById(baseAgentId);
    if (!base) throw new Error(`Base agent not found: ${baseAgentId}`);

    const personalAgents = repo.findByBaseAgent(baseAgentId);
    const syncedIds: string[] = [];

    for (const personal of personalAgents) {
      const effective = resolvedInstructions(personal, base);
      if (effective !== personal.instructions) {
        const updated = instructionOverridden(personal, effective);
        repo.save(updated);
        syncedIds.push(updated.id);
      }
    }

    return { syncedAgentIds: syncedIds } satisfies SyncOutcome;
  },
});
