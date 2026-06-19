import type { HarnessConfig, CommunicationSettings } from '../../../domain/index.js';

export interface UpdateCommunicationSettings {
  conduct(input: { teamId: string; patch: Partial<CommunicationSettings> }): HarnessConfig;
}
