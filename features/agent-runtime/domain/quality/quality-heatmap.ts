import type { QualitySignal, SignalTrend } from './quality-signal.js';
import type { WorkflowQualityProfile } from './workflow-quality-profile.js';
import type { MetricGate } from '../preset/harness-metric-config.js';

export type HarnessModule = 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';

export type GateCount = { warn: number; fail: number };

export type ModuleIntensity = {
  readonly module: HarnessModule;
  readonly correctness:    GateCount;
  readonly harnessBehavior:GateCount;
  readonly safety:         GateCount;
  readonly efficiency:     GateCount;
  readonly totalSignals: number;
  readonly trend: SignalTrend;
  readonly focusScore: number;
};

export type QualityHeatmap = {
  readonly computedAt: Date;
  readonly modules: ModuleIntensity[];
  readonly hottestModule: HarnessModule;
  readonly criticalSignals: QualitySignal[];
};

export interface QualityHeatmapProfileScopeSelection<T> {
  allProfiles(): T;
  declarationProfiles(declarationIds: readonly string[]): T;
}

export class QualityHeatmapProfileScope {
  private constructor(private readonly declarationIdsValue: readonly string[]) {}

  static from(input?: { readonly declarationIds?: readonly string[] }): QualityHeatmapProfileScope {
    return new QualityHeatmapProfileScope([...(input?.declarationIds ?? [])]);
  }

  select<T>(selection: QualityHeatmapProfileScopeSelection<T>): T {
    if (this.declarationIdsValue.length === 0) return selection.allProfiles();
    return selection.declarationProfiles([...this.declarationIdsValue]);
  }

  declarationIds(): readonly string[] {
    return [...this.declarationIdsValue];
  }
}

export interface QualityHeatmapProfileCandidateSelection<T> {
  present(profile: WorkflowQualityProfile): T;
  absent(): T;
}

export class QualityHeatmapProfileCandidate {
  private constructor(private readonly profileValue?: WorkflowQualityProfile) {}

  static fromOptional(profile?: WorkflowQualityProfile): QualityHeatmapProfileCandidate {
    return new QualityHeatmapProfileCandidate(
      profile ? cloneProfile(profile) : undefined,
    );
  }

  select<T>(selection: QualityHeatmapProfileCandidateSelection<T>): T {
    if (!this.profileValue) return selection.absent();
    return selection.present(cloneProfile(this.profileValue));
  }

  profiles(): readonly WorkflowQualityProfile[] {
    return this.select({
      present: profile => [profile],
      absent: () => [],
    });
  }
}

export class QualitySignalModule {
  private constructor(private readonly moduleValue: HarnessModule) {}

  static fromMetricId(metricId: string): QualitySignalModule {
    if (metricId.startsWith('docs.')) return new QualitySignalModule('DOCS');
    if (metricId.startsWith('mission.')) return new QualitySignalModule('MISSION');
    if (metricId.startsWith('goal.')) return new QualitySignalModule('GOAL');
    return new QualitySignalModule('WORKFLOW');
  }

  is(module: HarnessModule): boolean {
    return this.moduleValue === module;
  }

  snapshot(): HarnessModule {
    return this.moduleValue;
  }
}

export class QualitySignalTrendProfile {
  private constructor(private readonly signals: readonly QualitySignal[]) {}

  static from(signals: readonly QualitySignal[]): QualitySignalTrendProfile {
    return new QualitySignalTrendProfile(signals.map(cloneSignal));
  }

  trend(): SignalTrend {
    if (this.hasTrend('degrading')) return 'degrading';
    if (this.hasTrend('improving')) return 'improving';
    return 'stable';
  }

  private hasTrend(trend: SignalTrend): boolean {
    return this.signals.some(signal => signal.trend === trend);
  }
}

export class CriticalQualitySignalSet {
  private constructor(private readonly signalsValue: readonly QualitySignal[]) {}

  static from(signals: readonly QualitySignal[]): CriticalQualitySignalSet {
    return new CriticalQualitySignalSet(
      signals
        .filter(signal => signal.status === 'fail')
        .map(cloneSignal),
    );
  }

  signals(): QualitySignal[] {
    return this.signalsValue.map(cloneSignal);
  }
}

export class QualityAssessmentMoment {
  private constructor(private readonly assessedAtValue: Date) {}

  static now(): QualityAssessmentMoment {
    return new QualityAssessmentMoment(new Date());
  }

  static from(assessedAt: Date): QualityAssessmentMoment {
    return new QualityAssessmentMoment(new Date(assessedAt.getTime()));
  }

  assessedAt(): Date {
    return new Date(this.assessedAtValue.getTime());
  }
}

type GateKey = 'correctness' | 'harnessBehavior' | 'safety' | 'efficiency';
type GateBuckets = Record<GateKey, GateCount>;

const gateKeyOf = (gate: MetricGate): GateKey => {
  const map: Record<MetricGate, GateKey> = {
    'Correctness':    'correctness',
    'Harness Behavior': 'harnessBehavior',
    'Safety':         'safety',
    'Efficiency':     'efficiency',
  };
  return map[gate];
};

const focusScoreOf = (
  correctness: GateCount,
  harnessBehavior: GateCount,
  safety: GateCount,
  efficiency: GateCount,
  trend: SignalTrend,
): number => {
  const counts = [correctness, harnessBehavior, safety, efficiency];
  const base = counts.reduce((sum, g) => sum + g.fail * 3 + g.warn * 1, 0);
  return base + (trend === 'degrading' ? 2 : 0);
};

export const computeHeatmap = (
  allSignals: QualitySignal[],
  options: { readonly computedAt?: Date } = {},
): QualityHeatmap => {
  const MODULES: HarnessModule[] = ['DOCS', 'MISSION', 'GOAL', 'WORKFLOW'];

  const modules: ModuleIntensity[] = MODULES.map(mod => {
    const modSignals = signalsForModule(allSignals, mod);
    const buckets = gateBucketsFor(modSignals);
    const trend = QualitySignalTrendProfile.from(modSignals).trend();

    return {
      module: mod,
      correctness: buckets.correctness,
      harnessBehavior: buckets.harnessBehavior,
      safety: buckets.safety,
      efficiency: buckets.efficiency,
      totalSignals: modSignals.length,
      trend,
      focusScore: focusScoreOf(
        buckets.correctness,
        buckets.harnessBehavior,
        buckets.safety,
        buckets.efficiency,
        trend,
      ),
    };
  });

  const hottestModule = hottestModuleFrom(modules);
  const criticalSignals = CriticalQualitySignalSet.from(allSignals).signals();
  const computedAt = options.computedAt
    ? QualityAssessmentMoment.from(options.computedAt).assessedAt()
    : QualityAssessmentMoment.now().assessedAt();

  return { computedAt, modules, hottestModule, criticalSignals };
};

const signalsForModule = (
  signals: readonly QualitySignal[],
  module: HarnessModule,
): readonly QualitySignal[] =>
  signals.filter(signal => QualitySignalModule.fromMetricId(signal.metricId).is(module));

const gateBucketsFor = (signals: readonly QualitySignal[]): GateBuckets => {
  const buckets = emptyGateBuckets();

  for (const signal of signals) {
    countSignalIntoBucket(buckets[gateKeyOf(signal.gate)], signal);
  }

  return buckets;
};

const emptyGateBuckets = (): GateBuckets => ({
  correctness: emptyGateCount(),
  harnessBehavior: emptyGateCount(),
  safety: emptyGateCount(),
  efficiency: emptyGateCount(),
});

const emptyGateCount = (): GateCount => ({ warn: 0, fail: 0 });

const countSignalIntoBucket = (bucket: GateCount, signal: QualitySignal): void => {
  if (signal.status === 'warn') {
    bucket.warn += 1;
    return;
  }
  if (signal.status === 'fail') {
    bucket.fail += 1;
  }
};

const hottestModuleFrom = (modules: readonly ModuleIntensity[]): HarnessModule =>
  modules.reduce((a, b) => a.focusScore >= b.focusScore ? a : b).module;

function cloneSignal(signal: QualitySignal): QualitySignal {
  return { ...signal };
}

function cloneProfile(profile: WorkflowQualityProfile): WorkflowQualityProfile {
  return {
    ...profile,
    observations: profile.observations.map(observation => ({ ...observation })),
    signals: profile.signals.map(cloneSignal),
    gates: profile.gates.map(gate => ({ ...gate })),
    proposals: profile.proposals.map(proposal => ({ ...proposal })),
  };
}
