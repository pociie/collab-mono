import { harnessConfigInitialized, qualityMetricToggled } from '../../../domain/harness/harness-config.js';
import type { ToggleQualityMetric } from '../../ports/inbound/toggle-quality-metric.js';
import type { HarnessConfigRepository } from '../../ports/outbound/repositories.js';
import type { HarnessMetricCatalogReader } from '../../ports/outbound/harness-metric-catalog-reader.js';

export const createToggleQualityMetricUseCase = (
  repo: HarnessConfigRepository,
  catalogReader?: HarnessMetricCatalogReader,
): ToggleQualityMetric => ({
  conduct({ teamId, metricId }) {
    let config = repo.findByTeam(teamId);
    if (!config) {
      const seeds = catalogReader?.findAll().map(e => ({
        id: e.id,
        gate: e.gate,
        module: e.module,
        label: e.label,
        warnCondition: e.warnCondition,
        enabled: e.defaultEnabled,
      })) ?? [];
      config = harnessConfigInitialized(`${teamId}-harness`, teamId, seeds);
    }
    const updated = qualityMetricToggled(config, metricId);
    repo.save(updated);
    return updated;
  },
});
