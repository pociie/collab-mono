import type { QualitySignal, SignalTrend } from './quality-signal.js';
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

const moduleOf = (metricId: string): HarnessModule => {
  if (metricId.startsWith('docs.'))    return 'DOCS';
  if (metricId.startsWith('mission.')) return 'MISSION';
  if (metricId.startsWith('goal.'))    return 'GOAL';
  return 'WORKFLOW';
};

type GateKey = 'correctness' | 'harnessBehavior' | 'safety' | 'efficiency';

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
): QualityHeatmap => {
  const MODULES: HarnessModule[] = ['DOCS', 'MISSION', 'GOAL', 'WORKFLOW'];
  const empty = (): GateCount => ({ warn: 0, fail: 0 });

  const modules: ModuleIntensity[] = MODULES.map(mod => {
    const modSignals = allSignals.filter(s => moduleOf(s.metricId) === mod);
    const correctness    = empty();
    const harnessBehavior= empty();
    const safety         = empty();
    const efficiency     = empty();
    const buckets        = { correctness, harnessBehavior, safety, efficiency };

    for (const sig of modSignals) {
      const bucket = buckets[gateKeyOf(sig.gate)];
      if (sig.status === 'warn') bucket.warn += 1;
      else if (sig.status === 'fail') bucket.fail += 1;
    }

    const hasDegrading = modSignals.some(s => s.trend === 'degrading');
    const hasImproving = modSignals.some(s => s.trend === 'improving');
    const trend: SignalTrend = hasDegrading ? 'degrading' : hasImproving ? 'improving' : 'stable';

    return {
      module: mod,
      correctness, harnessBehavior, safety, efficiency,
      totalSignals: modSignals.length,
      trend,
      focusScore: focusScoreOf(correctness, harnessBehavior, safety, efficiency, trend),
    };
  });

  const hottestModule = modules.reduce((a, b) => a.focusScore >= b.focusScore ? a : b).module;
  const criticalSignals = allSignals.filter(s => s.status === 'fail');

  return { computedAt: new Date(), modules, hottestModule, criticalSignals };
};
