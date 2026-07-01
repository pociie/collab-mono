import type { HarnessQualityDashboard } from '../../../domain/quality/harness-quality-dashboard.js';
import type { HarnessQualityDashboardRepository } from '../../../application/ports/outbound/repositories.js';

export class InMemoryHarnessQualityDashboardRepository implements HarnessQualityDashboardRepository {
  private current: HarnessQualityDashboard | undefined = undefined;

  find(): HarnessQualityDashboard | undefined {
    return this.current;
  }

  save(dashboard: HarnessQualityDashboard): void {
    this.current = dashboard;
  }
}
