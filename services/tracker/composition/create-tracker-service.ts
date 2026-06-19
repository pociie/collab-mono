import type { ReportReaderPort } from '@collab/service-report';
import { createLocalReportTraceReader } from '../adapters/outbound/report/create-local-report-trace-reader.js';
import { createEngineHierarchyRelationInspector } from '../adapters/outbound/engine/create-engine-hierarchy-relation-inspector.js';
import type { TrackingHierarchyRelationInspector } from '../application/ports/outbound/hierarchy-relation-inspector.js';
import type { ReportTraceReader } from '../application/ports/outbound/report-trace-reader.js';
import { createTraceEvidenceUseCase } from '../application/use-cases/trace-evidence-use-case.js';
import { createTracePublicationUseCase } from '../application/use-cases/trace-publication-use-case.js';

export const createTrackerUseCases = (deps: {
  reportTraceReader: ReportTraceReader;
  hierarchyRelationInspector: TrackingHierarchyRelationInspector;
}) => {
  return {
    traceEvidence: createTraceEvidenceUseCase(deps),
    tracePublication: createTracePublicationUseCase(deps),
  };
};

export const createLocalTrackerService = (deps: {
  reportReader: ReportReaderPort;
}) => createTrackerUseCases({
  reportTraceReader: createLocalReportTraceReader(deps),
  hierarchyRelationInspector: createEngineHierarchyRelationInspector(),
});
