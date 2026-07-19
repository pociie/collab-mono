import type { ReportReaderPort } from '@collab/service-reporting';
import type { ReportTraceReader } from '../../../application/ports/outbound/report-trace-reader.js';
import { projectTrackingGraph } from '../../../domain/graph/project-tracking-graph.js';
import { mapReportRecordToTrackingSeed } from './map-report-record-to-tracking-seed.js';

export const createLocalReportTraceReader = (deps: {
  reportReader: ReportReaderPort;
}): ReportTraceReader => ({
  read: async (reportId) => {
    const record = await deps.reportReader.read(reportId);
    if (!record) return undefined;
    const seed = mapReportRecordToTrackingSeed(record);
    return {
      reportId: seed.reportId,
      sourceRevision: seed.sourceRevision,
      graph: projectTrackingGraph(seed),
    };
  },
});
