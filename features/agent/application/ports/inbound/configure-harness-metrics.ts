import type { HarnessMetricId } from '../../../domain/index.js';

export type HarnessMetricConfigOutcome = { updatedCount: number };

export interface ConfigureHarnessMetrics {
  conduct(input: {
    updates: {
      id: HarnessMetricId;
      enabled: boolean;
      warnThresholdOverride?: string;
    }[];
  }): HarnessMetricConfigOutcome;
}
