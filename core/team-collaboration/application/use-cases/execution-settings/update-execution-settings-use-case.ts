import { harnessConfigInitialized, executionSettingsUpdated } from '../../../domain/harness/harness-config.js';
import type { UpdateExecutionSettings } from '../../ports/inbound/update-execution-settings.js';
import type { HarnessConfigRepository } from '../../ports/outbound/repositories.js';

export const createUpdateExecutionSettingsUseCase = (
  repo: HarnessConfigRepository,
): UpdateExecutionSettings => ({
  conduct({ teamId, patch }) {
    const config = repo.findByTeam(teamId)
      ?? harnessConfigInitialized(`${teamId}-harness`, teamId);
    const updated = executionSettingsUpdated(config, patch);
    repo.save(updated);
    return updated;
  },
});
