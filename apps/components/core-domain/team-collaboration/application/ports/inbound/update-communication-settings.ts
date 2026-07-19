import type { HarnessConfig } from '../../../domain/harness/harness-config.js';
import type { CommunicationSettings } from '../../../domain/harness/execution-settings.js';

export interface UpdateCommunicationSettings {
  conduct(input: { teamId: string; patch: Partial<CommunicationSettings> }): HarnessConfig;
}
