import { harnessConfigInitialized, communicationSettingsUpdated } from '../../../domain/harness/harness-config.js';
import type { UpdateCommunicationSettings } from '../../ports/inbound/update-communication-settings.js';
import type { HarnessConfigRepository } from '../../ports/outbound/repositories.js';

export const createUpdateCommunicationSettingsUseCase = (
  repo: HarnessConfigRepository,
): UpdateCommunicationSettings => ({
  conduct({ teamId, patch }) {
    const config = repo.findByTeam(teamId)
      ?? harnessConfigInitialized(`${teamId}-harness`, teamId);
    const updated = communicationSettingsUpdated(config, patch);
    repo.save(updated);
    return updated;
  },
});
