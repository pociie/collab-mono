import {
  computeHeatmap,
  heatmapRefreshed, urgentSignalRaised,
} from '../../domain/index.js';
import type { QualitySignal, QualityHeatmap } from '../../domain/index.js';
import type { ComputeQualityHeatmap } from '../ports/inbound/compute-quality-heatmap.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
  HarnessSignalGateway,
  HarnessMetricConfigRepository,
} from '../ports/outbound/repositories.js';

export const createComputeQualityHeatmapUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  dashboardRepo: HarnessQualityDashboardRepository,
  metricRepo: HarnessMetricConfigRepository,
  gateway: HarnessSignalGateway,
): ComputeQualityHeatmap => ({
  async conduct(input) {
    const allProfiles = input?.declarationIds
      ? input.declarationIds.flatMap(id => {
          const p = profileRepo.findByDeclaration(id);
          return p ? [p] : [];
        })
      : profileRepo.findAll();

    const enabledMetrics = metricRepo.findAll().filter(m => m.enabled);
    const metricIds = enabledMetrics.map(m => m.id);

    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const rawSignals = await gateway.fetchSignals({
      modules: ['DOCS', 'MISSION', 'GOAL', 'WORKFLOW'],
      metricIds,
      since,
    });

    const gatewaySignals: QualitySignal[] = rawSignals.map(raw => {
      const config = enabledMetrics.find(m => m.id === raw.metricId);
      const threshold = config?.warnThresholdOverride ?? config?.defaultWarnThreshold ?? '';
      return {
        metricId: raw.metricId,
        gate: config?.gate ?? 'Correctness',
        currentValue: raw.value,
        threshold,
        status: 'pass' as const,
        trend: 'stable' as const,
        observationCount: 1,
      };
    });

    const allSignals: QualitySignal[] = [
      ...allProfiles.flatMap(p => p.signals),
      ...gatewaySignals,
    ];

    const heatmap: QualityHeatmap = computeHeatmap(allSignals);

    const existing = dashboardRepo.find();
    const dashboard = existing ?? {
      id: 'global-dashboard',
      heatmap,
      recentImprovements: [],
      pendingProposals: [],
      urgentSignals: [],
      lastAssessedAt: new Date(),
    };

    let updated = heatmapRefreshed(dashboard, heatmap);

    for (const signal of heatmap.criticalSignals) {
      updated = urgentSignalRaised(updated, signal);
    }

    dashboardRepo.save(updated);
    return heatmap;
  },
});
