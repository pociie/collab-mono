// [Phase 1] features/agent-runtime DEFAULT_HARNESS_METRICS → HarnessMetricCatalogReader (in-process)
//
// features/agent-runtime MetricGate: 'Harness Behavior' (with space)
// features/team-collaboration  MetricGate: 'HarnessBehavior'  (camelCase — matches preset.jsx)
// → normalizeGate()로 변환
//
// [Phase 2] apps/services/agent 분리 후 HTTP/gRPC 호출로 교체.

import { DEFAULT_HARNESS_METRICS } from '@collab/feature-agent-runtime/read-model';
import type {
  HarnessMetricCatalogReader,
  MetricCatalogEntry,
} from '../../../application/ports/outbound/harness-metric-catalog-reader.js';
import type { MetricGate, MetricModule } from '../../../domain/harness/quality-metric.js';

const normalizeGate = (gate: string): MetricGate => {
  if (gate === 'Harness Behavior') return 'HarnessBehavior';
  return gate as MetricGate;
};

export const createHarnessMetricCatalogReader = (): HarnessMetricCatalogReader => ({
  findAll(): MetricCatalogEntry[] {
    return DEFAULT_HARNESS_METRICS.map(m => ({
      id: m.id,
      gate: normalizeGate(m.gate),
      module: m.mod as MetricModule,
      label: m.label,
      warnCondition: m.defaultWarnThreshold,
      defaultEnabled: m.enabled,
    }));
  },
});
