import type { HarnessMetricId } from '../../../domain/preset/index.js';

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
