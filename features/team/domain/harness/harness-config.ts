import type { AgentCollaborationFlow } from './collaboration-flow.js';
import type { QualityMetric, MetricGate, MetricModule } from './quality-metric.js';
import type { ExecutionSettings, CommunicationSettings } from './execution-settings.js';
import { defaultExecutionSettings, defaultCommunicationSettings } from './execution-settings.js';

export type HarnessConfig = {
  readonly id: string;
  readonly teamId: string;
  readonly flows: ReadonlyArray<AgentCollaborationFlow>;
  readonly metrics: ReadonlyArray<QualityMetric>;
  readonly execution: ExecutionSettings;
  readonly communication: CommunicationSettings;
};

// ── Domain Errors ─────────────────────────────────────────────────────────────

export class FlowNotFoundError extends Error {
  constructor(flowId: string) {
    super(`Collaboration flow not found: ${flowId}`);
    this.name = 'FlowNotFoundError';
  }
}

export class MetricNotFoundError extends Error {
  constructor(metricId: string) {
    super(`Quality metric not found: ${metricId}`);
    this.name = 'MetricNotFoundError';
  }
}

// ── Domain Functions ──────────────────────────────────────────────────────────

export type MetricSeed = {
  readonly id: string;
  readonly gate: MetricGate;
  readonly module: MetricModule;
  readonly label: string;
  readonly warnCondition: string;
  readonly enabled?: boolean;
};

export const harnessConfigInitialized = (
  id: string,
  teamId: string,
  metricSeeds: ReadonlyArray<MetricSeed> = [],
): HarnessConfig => ({
  id,
  teamId,
  flows: [],
  metrics: metricSeeds.map(s => ({
    id: s.id,
    gate: s.gate,
    module: s.module,
    label: s.label,
    warnCondition: s.warnCondition,
    enabled: s.enabled ?? false,
  })),
  execution: defaultExecutionSettings(),
  communication: defaultCommunicationSettings(),
});

export const collaborationFlowConfigured = (
  config: HarnessConfig,
  flow: AgentCollaborationFlow,
): HarnessConfig => ({
  ...config,
  flows: config.flows.some(f => f.id === flow.id)
    ? config.flows.map(f => (f.id === flow.id ? flow : f))
    : [...config.flows, flow],
});

export const collaborationFlowRemoved = (
  config: HarnessConfig,
  flowId: string,
): HarnessConfig => {
  if (!config.flows.some(f => f.id === flowId)) {
    throw new FlowNotFoundError(flowId);
  }
  return { ...config, flows: config.flows.filter(f => f.id !== flowId) };
};

export const qualityMetricToggled = (
  config: HarnessConfig,
  metricId: string,
): HarnessConfig => {
  if (!config.metrics.some(m => m.id === metricId)) {
    throw new MetricNotFoundError(metricId);
  }
  return {
    ...config,
    metrics: config.metrics.map(m =>
      m.id === metricId ? { ...m, enabled: !m.enabled } : m,
    ),
  };
};

export const executionSettingsUpdated = (
  config: HarnessConfig,
  patch: Partial<ExecutionSettings>,
): HarnessConfig => ({
  ...config,
  execution: { ...config.execution, ...patch },
});

export const communicationSettingsUpdated = (
  config: HarnessConfig,
  patch: Partial<CommunicationSettings>,
): HarnessConfig => ({
  ...config,
  communication: { ...config.communication, ...patch },
});
