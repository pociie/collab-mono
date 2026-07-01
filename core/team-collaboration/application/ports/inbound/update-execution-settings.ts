import type { HarnessConfig } from '../../../domain/harness/harness-config.js';
import type { ExecutionSettings } from '../../../domain/harness/execution-settings.js';

export interface UpdateExecutionSettings {
  conduct(input: { teamId: string; patch: Partial<ExecutionSettings> }): HarnessConfig;
}
