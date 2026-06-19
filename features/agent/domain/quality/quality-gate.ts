import type { HarnessMetricId } from '../preset/harness-metric-config.js';

export type QualityGateKind =
  | 'output_format'
  | 'scope_boundary'
  | 'token_budget'
  | 'coordination_threshold';

export type QualityGate = {
  readonly id: string;
  readonly kind: QualityGateKind;
  readonly agentId: string;
  readonly triggeredBy: HarnessMetricId;
  readonly config: Record<string, unknown>;
};
