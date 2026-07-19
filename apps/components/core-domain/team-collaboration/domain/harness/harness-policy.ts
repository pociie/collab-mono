import type { HarnessConfig } from './harness-config.js';
import type { AgentCollaborationFlow } from './collaboration-flow.js';
import type { QualityMetric } from './quality-metric.js';

export const isFlowActive = (config: HarnessConfig, flowId: string): boolean =>
  config.flows.some(f => f.id === flowId);

export const isMetricEnabled = (config: HarnessConfig, metricId: string): boolean =>
  config.metrics.some(m => m.id === metricId && m.enabled);

export const flowOf = (
  config: HarnessConfig,
  flowId: string,
): AgentCollaborationFlow | undefined =>
  config.flows.find(f => f.id === flowId);

export const metricOf = (
  config: HarnessConfig,
  metricId: string,
): QualityMetric | undefined =>
  config.metrics.find(m => m.id === metricId);
