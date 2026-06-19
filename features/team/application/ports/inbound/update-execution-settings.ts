import type { HarnessConfig, ExecutionSettings } from '../../../domain/index.js';

export interface UpdateExecutionSettings {
  conduct(input: { teamId: string; patch: Partial<ExecutionSettings> }): HarnessConfig;
}
