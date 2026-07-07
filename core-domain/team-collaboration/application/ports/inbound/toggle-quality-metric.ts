import type { HarnessConfig } from '../../../domain/harness/harness-config.js';

export interface ToggleQualityMetric {
  conduct(input: { teamId: string; metricId: string }): HarnessConfig;
}
