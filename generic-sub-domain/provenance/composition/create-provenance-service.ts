import type { ReportReaderPort } from '@collab/service-reporting';
import { createLocalReportTraceReader } from '../adapters/outbound/report/create-local-report-trace-reader.js';
import { createEngineHierarchyRelationInspector } from '../adapters/outbound/engine/create-engine-hierarchy-relation-inspector.js';
import type { TrackingHierarchyRelationInspector } from '../application/ports/outbound/hierarchy-relation-inspector.js';
import type { ReportTraceReader } from '../application/ports/outbound/report-trace-reader.js';
import { createTraceEvidenceUseCase } from '../application/use-cases/trace-evidence-use-case.js';
import { createTracePublicationUseCase } from '../application/use-cases/trace-publication-use-case.js';
import type { TraceEvidence } from '../application/ports/inbound/trace-evidence.js';
import type { TracePublication } from '../application/ports/inbound/trace-publication.js';

export type ProvenanceUseCases = {
  traceEvidence: TraceEvidence;
  tracePublication: TracePublication;
};

export const createProvenanceUseCases = (deps: {
  reportTraceReader: ReportTraceReader;
  hierarchyRelationInspector: TrackingHierarchyRelationInspector;
}): ProvenanceUseCases => {
  return {
    traceEvidence: createTraceEvidenceUseCase(deps),
    tracePublication: createTracePublicationUseCase(deps),
  };
};

export const createLocalProvenanceService = (deps: {
  reportReader: ReportReaderPort;
}): ProvenanceUseCases => createProvenanceUseCases({
  reportTraceReader: createLocalReportTraceReader(deps),
  hierarchyRelationInspector: createEngineHierarchyRelationInspector(),
});
