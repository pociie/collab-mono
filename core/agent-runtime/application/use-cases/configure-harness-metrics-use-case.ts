import type { ConfigureHarnessMetrics, HarnessMetricConfigOutcome } from '../ports/inbound/configure-harness-metrics.js';
import type { HarnessMetricConfigRepository } from '../ports/outbound/repositories.js';

export const createConfigureHarnessMetricsUseCase = (
  repo: HarnessMetricConfigRepository,
): ConfigureHarnessMetrics => ({
  conduct({ updates }) {
    const configs = repo.findAll();
    const updated = configs.map(config => {
      const patch = updates.find(u => u.id === config.id);
      if (!patch) return config;
      return {
        ...config,
        enabled: patch.enabled,
        warnThresholdOverride: patch.warnThresholdOverride,
      };
    });
    repo.saveAll(updated);
    return { updatedCount: updates.length } satisfies HarnessMetricConfigOutcome;
  },
});
