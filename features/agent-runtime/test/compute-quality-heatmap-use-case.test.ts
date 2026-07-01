import { describe, expect, it } from 'vitest';
import {
  InMemoryHarnessMetricConfigRepository,
} from '../adapters/outbound/in-memory/in-memory-harness-metric-config-repository.js';
import {
  InMemoryHarnessQualityDashboardRepository,
} from '../adapters/outbound/in-memory/in-memory-harness-quality-dashboard-repository.js';
import {
  InMemoryWorkflowQualityProfileRepository,
} from '../adapters/outbound/in-memory/in-memory-workflow-quality-profile-repository.js';
import type {
  HarnessSignalGateway,
  RawSignalData,
} from '../application/ports/outbound/repositories.js';
import {
  createComputeQualityHeatmapUseCase,
  QualityHeatmapAssessmentMaterial,
  QualityHeatmapComputationRunner,
  QualityHeatmapMetricSelection,
  QualityHeatmapProfileSelection,
  type QualityHeatmapAssessmentMaterialAssembly,
} from '../application/use-cases/compute-quality-heatmap-use-case.js';
import type {
  QualitySignal,
  WorkflowQualityProfile,
} from '../domain/quality/index.js';

describe('compute quality heatmap use-case', () => {
  it('selects all profiles or requested declaration profiles through a profile selection collaborator', () => {
    const profileRepo = new InMemoryWorkflowQualityProfileRepository();
    profileRepo.save(profileFor('workflow-a', signalFor('docs.compile_errors')));
    profileRepo.save(profileFor('workflow-b', signalFor('goal.completion_ratio')));

    const selection = new QualityHeatmapProfileSelection(profileRepo);

    expect(selection.profiles().map(profile => profile.declarationId))
      .toEqual(['workflow-a', 'workflow-b']);
    expect(selection.profiles({ declarationIds: ['workflow-b', 'missing'] })
      .map(profile => profile.declarationId))
      .toEqual(['workflow-b']);
  });

  it('computes a heatmap and stores the dashboard through the computation runner', async () => {
    const profileRepo = new InMemoryWorkflowQualityProfileRepository();
    const dashboardRepo = new InMemoryHarnessQualityDashboardRepository();
    const metricRepo = new InMemoryHarnessMetricConfigRepository();
    const gateway = recordingSignalGateway([]);
    profileRepo.save(profileFor('workflow-a', signalFor('docs.compile_errors')));

    const heatmap = await new QualityHeatmapComputationRunner({
      profileSelection: new QualityHeatmapProfileSelection(profileRepo),
      dashboardRepo,
      metricSelection: new QualityHeatmapMetricSelection(metricRepo),
      gateway,
    }).compute({ declarationIds: ['workflow-a'] });

    expect(heatmap.criticalSignals).toHaveLength(1);
    expect(heatmap.hottestModule).toBe('DOCS');
    expect(dashboardRepo.find()?.heatmap.criticalSignals).toHaveLength(1);
    expect(gateway.requests).toHaveLength(1);
    expect(gateway.requests[0]?.metricIds.length).toBeGreaterThan(0);
  });

  it('depends on injected selection collaborators instead of repository concrete types', async () => {
    const dashboardRepo = new InMemoryHarnessQualityDashboardRepository();
    const metricRepo = new InMemoryHarnessMetricConfigRepository();
    const gateway = recordingSignalGateway([]);
    const profileSelection = {
      requests: [] as Array<{ declarationIds?: string[] } | undefined>,
      profiles(input?: { declarationIds?: string[] }) {
        this.requests.push(input);
        return [profileFor('workflow-selected', signalFor('workflow.needs_review_ratio'))];
      },
    };

    const heatmap = await new QualityHeatmapComputationRunner({
      profileSelection,
      dashboardRepo,
      metricSelection: new QualityHeatmapMetricSelection(metricRepo),
      gateway,
    }).compute({ declarationIds: ['workflow-selected'] });

    expect(profileSelection.requests).toEqual([{ declarationIds: ['workflow-selected'] }]);
    expect(heatmap.criticalSignals[0]?.metricId).toBe('workflow.needs_review_ratio');
    expect(dashboardRepo.find()?.heatmap.hottestModule).toBe('WORKFLOW');
  });

  it('assembles heatmap assessment material through an injected assembler', async () => {
    const dashboardRepo = new InMemoryHarnessQualityDashboardRepository();
    const metricRepo = new InMemoryHarnessMetricConfigRepository();
    const gateway = recordingSignalGateway([]);
    const received: unknown[] = [];
    const assessmentMaterialAssembler: QualityHeatmapAssessmentMaterialAssembly = {
      assemble(input) {
        received.push({
          profileCount: input.profiles.length,
          metricCount: input.metricConfigs.length,
          rawSignalCount: input.rawSignals.length,
        });
        return QualityHeatmapAssessmentMaterial.from(input);
      },
    };

    const heatmap = await new QualityHeatmapComputationRunner({
      profileSelection: {
        profiles: () => [profileFor('workflow-injected', signalFor('docs.compile_errors'))],
      },
      dashboardRepo,
      metricSelection: new QualityHeatmapMetricSelection(metricRepo),
      gateway,
      assessmentMaterialAssembler,
    }).compute();

    expect(heatmap.criticalSignals[0]?.metricId).toBe('docs.compile_errors');
    expect(received).toEqual([{
      profileCount: 1,
      metricCount: expect.any(Number),
      rawSignalCount: 0,
    }]);
  });

  it('uses the injected runtime clock as the quality assessment timestamp', async () => {
    const assessedAt = new Date('2026-06-29T12:00:00.000Z');
    const dashboardRepo = new InMemoryHarnessQualityDashboardRepository();
    const metricRepo = new InMemoryHarnessMetricConfigRepository();
    const gateway = recordingSignalGateway([]);

    const heatmap = await new QualityHeatmapComputationRunner({
      profileSelection: {
        profiles: () => [profileFor('workflow-clock', signalFor('docs.compile_errors'))],
      },
      dashboardRepo,
      metricSelection: new QualityHeatmapMetricSelection(metricRepo),
      gateway,
      clock: {
        now: () => assessedAt,
        nowMs: () => assessedAt.getTime(),
      },
    }).compute();

    expect(heatmap.computedAt).toEqual(assessedAt);
    expect(dashboardRepo.find()?.lastAssessedAt).toEqual(assessedAt);
  });

  it('keeps the compute quality heatmap inbound port delegated to the runner collaborator', async () => {
    const profileRepo = new InMemoryWorkflowQualityProfileRepository();
    const dashboardRepo = new InMemoryHarnessQualityDashboardRepository();
    profileRepo.save(profileFor('workflow-a', signalFor('workflow.needs_review_ratio')));

    const heatmap = await createComputeQualityHeatmapUseCase(
      profileRepo,
      dashboardRepo,
      new InMemoryHarnessMetricConfigRepository(),
      recordingSignalGateway([]),
    ).conduct({ declarationIds: ['workflow-a'] });

    expect(heatmap.criticalSignals[0]?.metricId).toBe('workflow.needs_review_ratio');
    expect(dashboardRepo.find()?.heatmap.hottestModule).toBe('WORKFLOW');
  });
});

const recordingSignalGateway = (
  signals: readonly RawSignalData[],
): HarnessSignalGateway & {
  readonly requests: Array<Parameters<HarnessSignalGateway['fetchSignals']>[0]>;
} => {
  const requests: Array<Parameters<HarnessSignalGateway['fetchSignals']>[0]> = [];
  return {
    requests,
    async fetchSignals(input) {
      requests.push(input);
      return [...signals];
    },
  };
};

const profileFor = (
  declarationId: string,
  signal: QualitySignal,
): WorkflowQualityProfile => ({
  id: `profile-${declarationId}`,
  declarationId,
  observations: [],
  signals: [signal],
  gates: [],
  proposals: [],
});

const signalFor = (metricId: QualitySignal['metricId']): QualitySignal => ({
  metricId,
  gate: 'Correctness',
  currentValue: 1,
  threshold: '>= 1',
  status: 'fail',
  trend: 'stable',
  observationCount: 1,
});
