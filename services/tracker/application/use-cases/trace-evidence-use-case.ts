import type { TraceEvidence } from '../ports/inbound/trace-evidence.js';
import type { ReportTraceReader } from '../ports/outbound/report-trace-reader.js';
import type { TrackingHierarchyRelationInspector } from '../ports/outbound/hierarchy-relation-inspector.js';
import { trackingDiagnostic } from '../../domain/diagnostics/tracking-diagnostic.js';
import { validateTrackingGraph } from '../../domain/graph/validate-tracking-graph.js';
import { traceProvenance } from '../../domain/provenance/trace-provenance.js';

export const createTraceEvidenceUseCase = (deps: {
  reportTraceReader: ReportTraceReader;
  hierarchyRelationInspector: TrackingHierarchyRelationInspector;
}): TraceEvidence => ({
  execute: async ({ reportId, evidenceId }) => {
    const snapshot = await deps.reportTraceReader.read(reportId);
    if (!snapshot) {
      return {
        paths: [],
        diagnostics: [trackingDiagnostic('error', 'tracker.report_not_found', `Report "${reportId}"를 찾을 수 없습니다.`)],
      };
    }

    const diagnostics = validateTrackingGraph(snapshot.graph, deps.hierarchyRelationInspector.inspect);
    if (diagnostics.some((item) => item.level === 'error')) return { paths: [], diagnostics };

    const nodeId = `evidence:${evidenceId}`;
    if (!snapshot.graph.nodesById[nodeId]) {
      return {
        paths: [],
        diagnostics: [trackingDiagnostic('error', 'tracker.node_not_found', `Evidence "${evidenceId}"를 찾을 수 없습니다.`)],
      };
    }

    const paths = traceProvenance(snapshot.graph, nodeId);
    if (paths.some((path) => path.truncated)) {
      diagnostics.push(trackingDiagnostic('warning', 'tracker.traversal_depth_exceeded', `Evidence "${evidenceId}"의 provenance 탐색이 최대 깊이를 초과했습니다.`));
    }
    return { paths, diagnostics };
  },
});
