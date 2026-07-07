import type { MetricGate, MetricModule } from '../../../domain/harness/quality-metric.js';

// features/agent-runtime 지표 카탈로그 읽기 — HarnessConfig 초기화 시 전체 지표 목록을 가져온다.
// [Phase 1] features/agent-runtime에서 in-process import (create-harness-metric-catalog-reader.ts)
// [Phase 2] apps/services/agent 분리 후 HTTP/gRPC 호출로 교체

export type MetricCatalogEntry = {
  readonly id: string;
  readonly gate: MetricGate;
  readonly module: MetricModule;
  readonly label: string;
  readonly warnCondition: string;
  readonly defaultEnabled: boolean;
};

export interface HarnessMetricCatalogReader {
  findAll(): MetricCatalogEntry[];
}
