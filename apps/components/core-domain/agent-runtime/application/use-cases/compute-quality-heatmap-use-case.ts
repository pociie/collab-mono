import {
  HarnessQualityAssessment,
  QualityHeatmapProfileCandidate,
  QualityHeatmapProfileScope,
  type QualityHeatmap,
  type WorkflowQualityProfile,
} from '../../domain/quality/index.js';
import {
  HarnessMetricCatalog,
  type HarnessMetricConfig,
} from '../../domain/preset/index.js';
import type { ComputeQualityHeatmap } from '../ports/inbound/compute-quality-heatmap.js';
import type {
  WorkflowQualityProfileRepository,
  HarnessQualityDashboardRepository,
  HarnessSignalGateway,
  HarnessMetricConfigRepository,
  RawSignalData,
} from '../ports/outbound/repositories.js';
import {
  type RuntimeClock,
  SystemRuntimeClock,
} from '../runtime-clock.js';

export interface QualityHeatmapProfileSelector {
  profiles(input?: { declarationIds?: string[] }): readonly WorkflowQualityProfile[];
}

export class QualityHeatmapProfileSelection {
  constructor(private readonly profileRepo: WorkflowQualityProfileRepository) {}

  profiles(input?: { declarationIds?: string[] }): readonly WorkflowQualityProfile[] {
    return QualityHeatmapProfileScope.from(input).select({
      allProfiles: () => this.profileRepo.findAll(),
      declarationProfiles: declarationIds => declarationIds.flatMap(id => {
        return QualityHeatmapProfileCandidate.fromOptional(
          this.profileRepo.findByDeclaration(id),
        ).profiles();
      }),
    });
  }
}

export interface QualityHeatmapMetricSelector {
  selection(): ReturnType<ReturnType<typeof HarnessMetricCatalog.rehydrate>['enabledMetricSelection']>;
}

export class QualityHeatmapMetricSelection {
  constructor(private readonly metricRepo: HarnessMetricConfigRepository) {}

  selection(): ReturnType<ReturnType<typeof HarnessMetricCatalog.rehydrate>['enabledMetricSelection']> {
    return HarnessMetricCatalog.rehydrate(this.metricRepo.findAll()).enabledMetricSelection();
  }
}

export class QualityHeatmapAssessmentMaterial {
  private constructor(private readonly input: {
    readonly profiles: readonly WorkflowQualityProfile[];
    readonly metricConfigs: readonly HarnessMetricConfig[];
    readonly rawSignals: readonly RawSignalData[];
    readonly dashboardRepo: HarnessQualityDashboardRepository;
    readonly assessedAt: Date;
  }) {}

  static from(input: {
    readonly profiles: readonly WorkflowQualityProfile[];
    readonly metricConfigs: readonly HarnessMetricConfig[];
    readonly rawSignals: readonly RawSignalData[];
    readonly dashboardRepo: HarnessQualityDashboardRepository;
    readonly assessedAt: Date;
  }): QualityHeatmapAssessmentMaterial {
    return new QualityHeatmapAssessmentMaterial(input);
  }

  assessment(): ReturnType<HarnessQualityAssessment['assessmentOutcome']> {
    return HarnessQualityAssessment.from({
      profiles: this.input.profiles,
      metricConfigs: this.input.metricConfigs,
      rawSignals: this.input.rawSignals,
      existingDashboard: this.input.dashboardRepo.find(),
      assessedAt: this.input.assessedAt,
    }).assessmentOutcome();
  }
}

export interface QualityHeatmapAssessmentMaterialAssembly {
  assemble(input: {
    readonly profiles: readonly WorkflowQualityProfile[];
    readonly metricConfigs: readonly HarnessMetricConfig[];
    readonly rawSignals: readonly RawSignalData[];
    readonly dashboardRepo: HarnessQualityDashboardRepository;
    readonly assessedAt: Date;
  }): QualityHeatmapAssessmentMaterial;
}

export class DefaultQualityHeatmapAssessmentMaterialAssembler
implements QualityHeatmapAssessmentMaterialAssembly {
  assemble(input: {
    readonly profiles: readonly WorkflowQualityProfile[];
    readonly metricConfigs: readonly HarnessMetricConfig[];
    readonly rawSignals: readonly RawSignalData[];
    readonly dashboardRepo: HarnessQualityDashboardRepository;
    readonly assessedAt: Date;
  }): QualityHeatmapAssessmentMaterial {
    return QualityHeatmapAssessmentMaterial.from(input);
  }
}

export class QualityHeatmapComputationRunner {
  private readonly assessmentMaterialAssembler: QualityHeatmapAssessmentMaterialAssembly;
  private readonly clock: RuntimeClock;

  constructor(private readonly dependencies: {
    readonly profileSelection: QualityHeatmapProfileSelector;
    readonly metricSelection: QualityHeatmapMetricSelector;
    readonly dashboardRepo: HarnessQualityDashboardRepository;
    readonly gateway: HarnessSignalGateway;
    readonly assessmentMaterialAssembler?: QualityHeatmapAssessmentMaterialAssembly;
    readonly clock?: RuntimeClock;
  }) {
    this.assessmentMaterialAssembler =
      dependencies.assessmentMaterialAssembler
      ?? new DefaultQualityHeatmapAssessmentMaterialAssembler();
    this.clock = dependencies.clock ?? new SystemRuntimeClock();
  }

  async compute(input?: { declarationIds?: string[] }): Promise<QualityHeatmap> {
    const profiles = this.dependencies.profileSelection.profiles(input);
    const enabledMetricSelection = this.dependencies.metricSelection.selection();
    const signalScope = enabledMetricSelection.signalCollectionScope();
    const rawSignals = await this.dependencies.gateway.fetchSignals({
      modules: signalScope.modules(),
      metricIds: signalScope.metricIds(),
      since: signalScope.since(),
    });
    const assessment = this.assessmentMaterialAssembler.assemble({
      profiles,
      metricConfigs: enabledMetricSelection.metrics(),
      rawSignals,
      dashboardRepo: this.dependencies.dashboardRepo,
      assessedAt: this.assessedAt(),
    }).assessment();

    this.dependencies.dashboardRepo.save(assessment.dashboard());
    return assessment.heatmap();
  }

  private assessedAt(): Date {
    return this.clock.now();
  }
}

export const createComputeQualityHeatmapUseCase = (
  profileRepo: WorkflowQualityProfileRepository,
  dashboardRepo: HarnessQualityDashboardRepository,
  metricRepo: HarnessMetricConfigRepository,
  gateway: HarnessSignalGateway,
): ComputeQualityHeatmap => {
  const runner = new QualityHeatmapComputationRunner({
    profileSelection: new QualityHeatmapProfileSelection(profileRepo),
    dashboardRepo,
    metricSelection: new QualityHeatmapMetricSelection(metricRepo),
    gateway,
  });

  return {
    async conduct(input) {
      return runner.compute(input);
    },
  };
};
