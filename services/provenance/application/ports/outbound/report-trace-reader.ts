import type { TrackingGraph } from '../../../domain/graph/tracking-graph.js';

export type ReportTraceSnapshot = {
  reportId: string;
  sourceRevision: number;
  graph: TrackingGraph;
};

export interface ReportTraceReader {
  read(reportId: string): Promise<ReportTraceSnapshot | undefined>;
}
