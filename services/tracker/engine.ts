// Composition Root
// adapter → application → domain 의존 방향을 외부에서 조립하는 유일한 장소
// 외부 소비자는 이 파일과 index.ts 두 진입점만 참조한다

import { createLocalReportTraceReader } from './adapters/outbound/report/create-local-report-trace-reader.js';
import { createEngineHierarchyRelationInspector } from './adapters/outbound/engine/create-engine-hierarchy-relation-inspector.js';

export { createEngineHierarchyRelationInspector };
import { createTraceEvidenceUseCase } from './application/use-cases/trace-evidence-use-case.js';
import { createTracePublicationUseCase } from './application/use-cases/trace-publication-use-case.js';
import type { TraceEvidence } from './application/ports/inbound/trace-evidence.js';
import type { TracePublication } from './application/ports/inbound/trace-publication.js';
import type { ReportTraceReader } from './application/ports/outbound/report-trace-reader.js';
import type { TrackingHierarchyRelationInspector } from './application/ports/outbound/hierarchy-relation-inspector.js';
import type { ReportReaderPort } from '@collab/service-report';

export type TrackerComposition = {
  traceEvidence: TraceEvidence;
  tracePublication: TracePublication;
};

// services/report의 ReportReaderPort를 주입받아 로컬 추적 서비스를 조립한다
// 가장 일반적인 사용 방식 — 같은 프로세스에서 report와 함께 실행되는 경우
export const createLocalTrackerComposition = (deps: {
  reportReader: ReportReaderPort;
}): TrackerComposition => {
  const reportTraceReader = createLocalReportTraceReader(deps);
  const hierarchyRelationInspector = createEngineHierarchyRelationInspector();
  return {
    traceEvidence: createTraceEvidenceUseCase({ reportTraceReader, hierarchyRelationInspector }),
    tracePublication: createTracePublicationUseCase({ reportTraceReader, hierarchyRelationInspector }),
  };
};

// 어댑터를 직접 주입하는 저수준 팩토리 — 커스텀 trace reader나 inspector가 필요한 경우
export const createTrackerComposition = (deps: {
  reportTraceReader: ReportTraceReader;
  hierarchyRelationInspector: TrackingHierarchyRelationInspector;
}): TrackerComposition => ({
  traceEvidence: createTraceEvidenceUseCase(deps),
  tracePublication: createTracePublicationUseCase(deps),
});
