import type {
  HarnessMetricConfig,
  HarnessMetricId,
} from '../preset/index.js';
import {
  heatmapRefreshed,
  urgentSignalRaised,
  type HarnessQualityDashboard,
} from './harness-quality-dashboard.js';
import {
  computeHeatmap,
  QualityAssessmentMoment,
  type QualityHeatmap,
} from './quality-heatmap.js';
import type {
  QualitySignal,
} from './quality-signal.js';
import type {
  WorkflowQualityProfile,
} from './workflow-quality-profile.js';

export interface HarnessRawQualitySignal {
  readonly metricId: HarnessMetricId;
  readonly value: number;
  readonly capturedAt: Date;
}

export interface HarnessQualityAssessmentInput {
  readonly profiles: readonly WorkflowQualityProfile[];
  readonly metricConfigs: readonly HarnessMetricConfig[];
  readonly rawSignals: readonly HarnessRawQualitySignal[];
  readonly existingDashboard?: HarnessQualityDashboard;
  readonly assessedAt?: Date;
}

export interface HarnessQualityAssessmentResult {
  readonly heatmap: QualityHeatmap;
  readonly dashboard: HarnessQualityDashboard;
}

export class HarnessQualityAssessmentOutcome {
  private constructor(private readonly value: HarnessQualityAssessmentResult) {}

  static from(result: HarnessQualityAssessmentResult): HarnessQualityAssessmentOutcome {
    return new HarnessQualityAssessmentOutcome({
      heatmap: cloneHeatmap(result.heatmap),
      dashboard: cloneDashboard(result.dashboard),
    });
  }

  heatmap(): QualityHeatmap {
    return cloneHeatmap(this.value.heatmap);
  }

  dashboard(): HarnessQualityDashboard {
    return cloneDashboard(this.value.dashboard);
  }

  hasCriticalSignals(): boolean {
    return this.value.heatmap.criticalSignals.length > 0;
  }

  focusedModule(): QualityHeatmap['hottestModule'] {
    return this.value.heatmap.hottestModule;
  }

  snapshot(): HarnessQualityAssessmentResult {
    return {
      heatmap: this.heatmap(),
      dashboard: this.dashboard(),
    };
  }
}

export class HarnessQualityAssessment {
  private constructor(private readonly input: HarnessQualityAssessmentInput) {}

  static from(input: HarnessQualityAssessmentInput): HarnessQualityAssessment {
    return new HarnessQualityAssessment(input);
  }

  assessmentOutcome(): HarnessQualityAssessmentOutcome {
    const assessedAt = this.assessedAt();
    const heatmap = computeHeatmap(this.allSignals(), { computedAt: assessedAt });
    const dashboard = this.dashboardWith(heatmap);
    return HarnessQualityAssessmentOutcome.from({ heatmap, dashboard });
  }

  assess(): HarnessQualityAssessmentResult {
    return this.assessmentOutcome().snapshot();
  }

  private allSignals(): QualitySignal[] {
    return [
      ...this.input.profiles.flatMap(profile => profile.signals),
      ...this.gatewaySignals(),
    ];
  }

  private gatewaySignals(): QualitySignal[] {
    return this.input.rawSignals.map(raw => {
      const config = this.input.metricConfigs.find(metric => metric.id === raw.metricId);
      return {
        metricId: raw.metricId,
        gate: config?.gate ?? 'Correctness',
        currentValue: raw.value,
        threshold: config?.warnThresholdOverride ?? config?.defaultWarnThreshold ?? '',
        status: 'pass' as const,
        trend: 'stable' as const,
        observationCount: 1,
      };
    });
  }

  private dashboardWith(heatmap: QualityHeatmap): HarnessQualityDashboard {
    const base = this.input.existingDashboard ?? {
      id: 'global-dashboard',
      heatmap,
      recentImprovements: [],
      pendingProposals: [],
      urgentSignals: [],
      lastAssessedAt: new Date(heatmap.computedAt.getTime()),
    };
    return heatmap.criticalSignals.reduce(
      (dashboard, signal) => urgentSignalRaised(dashboard, signal),
      heatmapRefreshed(base, heatmap),
    );
  }

  private assessedAt(): Date {
    return this.input.assessedAt
      ? QualityAssessmentMoment.from(this.input.assessedAt).assessedAt()
      : QualityAssessmentMoment.now().assessedAt();
  }
}

const cloneHeatmap = (heatmap: QualityHeatmap): QualityHeatmap => ({
  computedAt: new Date(heatmap.computedAt.getTime()),
  modules: heatmap.modules.map(module => ({
    ...module,
    correctness: { ...module.correctness },
    harnessBehavior: { ...module.harnessBehavior },
    safety: { ...module.safety },
    efficiency: { ...module.efficiency },
  })),
  hottestModule: heatmap.hottestModule,
  criticalSignals: heatmap.criticalSignals.map(signal => ({ ...signal })),
});

const cloneDashboard = (dashboard: HarnessQualityDashboard): HarnessQualityDashboard => ({
  ...dashboard,
  heatmap: cloneHeatmap(dashboard.heatmap),
  recentImprovements: cloneUnknown(dashboard.recentImprovements) as HarnessQualityDashboard['recentImprovements'],
  pendingProposals: cloneUnknown(dashboard.pendingProposals) as HarnessQualityDashboard['pendingProposals'],
  urgentSignals: dashboard.urgentSignals.map(signal => ({ ...signal })),
  lastAssessedAt: new Date(dashboard.lastAssessedAt.getTime()),
});

const cloneUnknown = (value: unknown): unknown => {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';
