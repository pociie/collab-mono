import type { HarnessMetricConfig } from '../../../domain/preset/harness-metric-config.js';
import { DEFAULT_HARNESS_METRICS } from '../../../domain/preset/harness-metric-config.js';
import type { HarnessMetricConfigRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryHarnessMetricConfigRepository implements HarnessMetricConfigRepository {
  private store: HarnessMetricConfig[] = DEFAULT_HARNESS_METRICS.map(m => ({ ...m }));

  findAll(): HarnessMetricConfig[] {
    return [...this.store];
  }

  saveAll(configs: HarnessMetricConfig[]): void {
    this.store = configs.map(c => ({ ...c }));
  }
}
