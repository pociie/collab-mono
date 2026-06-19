import type { HarnessMetricId, MetricGate } from '../preset/harness-metric-config.js';

export type SignalStatus = 'pass' | 'warn' | 'fail';
export type SignalTrend  = 'improving' | 'stable' | 'degrading';

export type QualitySignal = {
  readonly metricId: HarnessMetricId;
  readonly gate: MetricGate;
  readonly currentValue: number;
  readonly threshold: string;
  readonly status: SignalStatus;
  readonly trend: SignalTrend;
  readonly observationCount: number;
};
