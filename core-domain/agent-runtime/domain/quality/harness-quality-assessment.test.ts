import { describe, expect, it } from 'vitest';
import {
  CriticalQualitySignalSet,
  HarnessQualityAssessment,
  QualityAssessmentMoment,
  QualityHeatmapProfileCandidate,
  QualityHeatmapProfileScope,
  QualitySignalModule,
  QualitySignalTrendProfile,
  type QualitySignal,
  type WorkflowQualityProfile,
} from './index.js';
import type {
  HarnessMetricConfig,
} from '../preset/index.js';

const metricConfig = (
  id: HarnessMetricConfig['id'],
  overrides?: Partial<HarnessMetricConfig>,
): HarnessMetricConfig => ({
  id,
  gate: 'Correctness',
  mod: 'WORKFLOW',
  label: id,
  defaultWarnThreshold: '>= 1',
  enabled: true,
  ...overrides,
});

const profile = (signals: WorkflowQualityProfile['signals']): WorkflowQualityProfile => ({
  id: 'profile-1',
  declarationId: 'workflow-1',
  observations: [],
  signals,
  gates: [],
  proposals: [],
});

describe('HarnessQualityAssessment', () => {
  it('classifies quality signal modules through a domain value object', () => {
    expect(QualitySignalModule.fromMetricId('docs.compile_errors').snapshot()).toBe('DOCS');
    expect(QualitySignalModule.fromMetricId('mission.route_failures').snapshot()).toBe('MISSION');
    expect(QualitySignalModule.fromMetricId('goal.completion_rate').snapshot()).toBe('GOAL');
    expect(QualitySignalModule.fromMetricId('workflow.low_confidence_ratio').snapshot()).toBe('WORKFLOW');
    expect(QualitySignalModule.fromMetricId('unknown.metric').is('WORKFLOW')).toBe(true);
  });

  it('expresses heatmap trend and critical signals as reusable quality materials', () => {
    const improvingSignals: QualitySignal[] = [{
      metricId: 'workflow.low_confidence_ratio',
      gate: 'Correctness' as const,
      currentValue: 0.2,
      threshold: '>= 1',
      status: 'warn' as const,
      trend: 'improving' as const,
      observationCount: 2,
    }];
    const signals: QualitySignal[] = [
      {
        metricId: 'workflow.low_confidence_ratio',
        gate: 'Correctness' as const,
        currentValue: 0.2,
        threshold: '>= 1',
        status: 'warn' as const,
        trend: 'improving' as const,
        observationCount: 2,
      },
      {
        metricId: 'workflow.proposal_validation_failures',
        gate: 'Safety' as const,
        currentValue: 2,
        threshold: '>= 1',
        status: 'fail' as const,
        trend: 'degrading' as const,
        observationCount: 3,
      },
    ];
    const critical = CriticalQualitySignalSet.from(signals);

    signals[1] = {
      ...signals[1]!,
      metricId: 'workflow.low_confidence_ratio',
    };
    const firstRead = critical.signals();
    firstRead[0] = {
      ...firstRead[0]!,
      metricId: 'workflow.low_confidence_ratio',
    };

    expect(QualitySignalTrendProfile.from(improvingSignals).trend()).toBe('improving');
    expect(QualitySignalTrendProfile.from([
      ...improvingSignals,
      {
        ...improvingSignals[0]!,
        metricId: 'workflow.proposal_validation_failures',
        trend: 'degrading',
      },
    ]).trend()).toBe('degrading');
    expect(CriticalQualitySignalSet.from([]).signals()).toEqual([]);
    expect(critical.signals()).toEqual([
      expect.objectContaining({
        metricId: 'workflow.proposal_validation_failures',
        status: 'fail',
      }),
    ]);
  });

  it('expresses quality assessment time as an immutable value object', () => {
    const source = new Date('2026-06-29T12:00:00.000Z');
    const moment = QualityAssessmentMoment.from(source);
    const snapshot = moment.assessedAt();

    source.setUTCFullYear(2030);
    snapshot.setUTCFullYear(2031);

    expect(moment.assessedAt().toISOString()).toBe('2026-06-29T12:00:00.000Z');
    expect(QualityAssessmentMoment.now().assessedAt()).toBeInstanceOf(Date);
  });

  it('expresses heatmap profile scope as a domain selection object', () => {
    const allProfileScope = QualityHeatmapProfileScope.from();
    const declarationProfileScope = QualityHeatmapProfileScope.from({
      declarationIds: ['workflow-a', 'workflow-b'],
    });

    expect(allProfileScope.select({
      allProfiles: () => 'all-profiles',
      declarationProfiles: ids => `declarations:${ids.join(',')}`,
    })).toBe('all-profiles');
    expect(declarationProfileScope.select({
      allProfiles: () => 'all-profiles',
      declarationProfiles: ids => `declarations:${ids.join(',')}`,
    })).toBe('declarations:workflow-a,workflow-b');
    expect(declarationProfileScope.declarationIds()).toEqual(['workflow-a', 'workflow-b']);
  });

  it('expresses optional heatmap profile candidates as quality material', () => {
    const sourceProfile = profile([{
      metricId: 'workflow.low_confidence_ratio',
      gate: 'Correctness',
      currentValue: 1,
      threshold: '>= 1',
      status: 'fail',
      trend: 'stable',
      observationCount: 1,
    }]);
    const candidate = QualityHeatmapProfileCandidate.fromOptional(sourceProfile);
    sourceProfile.signals[0] = {
      ...sourceProfile.signals[0]!,
      metricId: 'docs.compile_errors',
    };

    const selectedProfiles = candidate.profiles();
    selectedProfiles[0]!.signals[0] = {
      ...selectedProfiles[0]!.signals[0]!,
      metricId: 'mission.sequence_cycle',
    };

    expect(QualityHeatmapProfileCandidate.fromOptional().profiles()).toEqual([]);
    expect(candidate.select({
      present: selected => selected.declarationId,
      absent: () => 'absent',
    })).toBe('workflow-1');
    expect(candidate.profiles()[0]?.signals[0]?.metricId).toBe('workflow.low_confidence_ratio');
  });

  it('combines profile and gateway signals into a heatmap and dashboard', () => {
    const assessment = HarnessQualityAssessment.from({
      profiles: [
        profile([{
          metricId: 'workflow.proposal_validation_failures',
          gate: 'Correctness',
          currentValue: 2,
          threshold: '>= 1',
          status: 'fail',
          trend: 'degrading',
          observationCount: 3,
        }]),
      ],
      metricConfigs: [
        metricConfig('workflow.low_confidence_ratio', {
          gate: 'Harness Behavior',
          warnThresholdOverride: '>= 0.3',
        }),
      ],
      rawSignals: [{
        metricId: 'workflow.low_confidence_ratio',
        value: 0.4,
        capturedAt: new Date('2026-01-01T00:00:00.000Z'),
      }],
    });
    const outcome = assessment.assessmentOutcome();
    const assessed = outcome.snapshot();

    expect(outcome.hasCriticalSignals()).toBe(true);
    expect(outcome.focusedModule()).toBe('WORKFLOW');
    expect(assessed.heatmap.hottestModule).toBe('WORKFLOW');
    expect(assessed.heatmap.criticalSignals).toEqual([
      expect.objectContaining({
        metricId: 'workflow.proposal_validation_failures',
        status: 'fail',
      }),
    ]);
    expect(assessed.dashboard).toMatchObject({
      id: 'global-dashboard',
      urgentSignals: [
        expect.objectContaining({ metricId: 'workflow.proposal_validation_failures' }),
      ],
    });
    expect(assessment.assess()).toMatchObject({
      heatmap: {
        hottestModule: assessed.heatmap.hottestModule,
        criticalSignals: assessed.heatmap.criticalSignals,
      },
      dashboard: {
        id: assessed.dashboard.id,
        urgentSignals: assessed.dashboard.urgentSignals,
      },
    });
  });

  it('refreshes an existing dashboard while preserving existing records', () => {
    const existing = HarnessQualityAssessment.from({
      profiles: [],
      metricConfigs: [],
      rawSignals: [],
    }).assess().dashboard;

    const assessed = HarnessQualityAssessment.from({
      profiles: [],
      metricConfigs: [metricConfig('docs.compile_errors')],
      rawSignals: [{
        metricId: 'docs.compile_errors',
        value: 0,
        capturedAt: new Date('2026-01-01T00:00:00.000Z'),
      }],
      existingDashboard: {
        ...existing,
        recentImprovements: [{
          id: 'applied-1',
          proposalId: 'proposal-1',
          appliedAt: new Date('2026-01-01T00:00:00.000Z'),
          autoApplied: false,
          target: {
            kind: 'workflow_spec',
            declarationId: 'workflow-1',
            field: 'trigger',
            current: 'manual',
            suggested: 'confidence',
            rationale: 'kept',
          },
          signalIds: ['workflow.proposal_validation_failures'],
          changeDescription: 'kept',
          rollbackSnapshot: {},
        }],
      },
    }).assess();

    expect(assessed.dashboard.recentImprovements).toEqual([
      expect.objectContaining({ id: 'applied-1' }),
    ]);
    expect(assessed.heatmap.modules.find(module => module.module === 'DOCS')?.totalSignals).toBe(1);
  });

  it('keeps assessment outcome snapshots isolated from mutation', () => {
    const outcome = HarnessQualityAssessment.from({
      profiles: [
        profile([{
          metricId: 'workflow.proposal_validation_failures',
          gate: 'Correctness',
          currentValue: 2,
          threshold: '>= 1',
          status: 'fail',
          trend: 'degrading',
          observationCount: 3,
        }]),
      ],
      metricConfigs: [],
      rawSignals: [],
    }).assessmentOutcome();

    const heatmap = outcome.heatmap();
    heatmap.criticalSignals[0] = {
      ...heatmap.criticalSignals[0],
      metricId: 'workflow.avg_prompt_runs_per_step',
    };
    heatmap.modules[0].correctness.fail = 999;

    const dashboard = outcome.dashboard();
    dashboard.urgentSignals[0] = {
      ...dashboard.urgentSignals[0],
      metricId: 'workflow.avg_prompt_runs_per_step',
    };
    dashboard.heatmap.modules[0].correctness.fail = 999;

    expect(outcome.heatmap().criticalSignals[0].metricId).toBe('workflow.proposal_validation_failures');
    expect(outcome.heatmap().modules[0].correctness.fail).not.toBe(999);
    expect(outcome.dashboard().urgentSignals[0].metricId).toBe('workflow.proposal_validation_failures');
    expect(outcome.dashboard().heatmap.modules[0].correctness.fail).not.toBe(999);
  });
});
