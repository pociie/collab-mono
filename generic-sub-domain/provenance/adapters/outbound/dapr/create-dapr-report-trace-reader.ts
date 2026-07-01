import type { ReportTraceReader } from '../../../application/ports/outbound/report-trace-reader.js';
import { projectTrackingGraph } from '../../../domain/graph/project-tracking-graph.js';
import { mapReportRecordToTrackingSeed } from '../report/map-report-record-to-tracking-seed.js';

// @dapr/dapr DaprClient.invoker 와 duck-type 호환되는 최소 인터페이스.
export type DaprInvokerClientLike = {
  invoker: {
    invoke(appId: string, methodName: string, method: string, data?: unknown): Promise<unknown>;
  };
};

// Dapr Service Invocation 경유로 app-report의 ReadReport gRPC 엔드포인트를 호출한다.
// tracker가 report의 메모리를 직접 공유하지 않고 독립 프로세스로 분리된다 (AD-3, AD-14 충족).
export const createDaprReportTraceReader = (
  dapr: DaprInvokerClientLike,
  reportAppId = 'app-report',
): ReportTraceReader => ({
  async read(reportId) {
    const response = await dapr.invoker.invoke(
      reportAppId,
      'readReport',
      'POST',
      { reportId },
    ) as { recordJson: unknown } | null;

    if (!response?.recordJson) return undefined;

    const json = Buffer.isBuffer(response.recordJson)
      ? response.recordJson.toString('utf8')
      : String(response.recordJson);

    const record = JSON.parse(json);
    if (!record) return undefined;

    const seed = mapReportRecordToTrackingSeed(record);
    return {
      reportId: seed.reportId,
      sourceRevision: seed.sourceRevision,
      graph: projectTrackingGraph(seed),
    };
  },
});
