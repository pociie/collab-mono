export type MetricGate = 'Correctness' | 'HarnessBehavior' | 'Efficiency' | 'Safety';
export type MetricModule = 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';

export type QualityMetric = {
  readonly id: string;
  readonly gate: MetricGate;
  readonly module: MetricModule;
  readonly label: string;          // "compile 오류 수"
  readonly warnCondition: string;  // "≥ 1건"
  readonly enabled: boolean;
};
