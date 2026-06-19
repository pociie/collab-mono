import type { HarnessConfig } from '../../../domain/index.js';

export interface ToggleQualityMetric {
  conduct(input: { teamId: string; metricId: string }): HarnessConfig;
}
