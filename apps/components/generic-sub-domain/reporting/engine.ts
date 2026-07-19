// Composition Root
// adapter -> application -> domain 의존 방향을 외부에서 조립하는 진입점

export {
  createInMemoryReportComposition,
  createReportComposition,
} from './composition/create-report-composition.js';
export type {
  EventIdGenerator,
  ReportComposition,
  ReportEventJournal,
} from './composition/create-report-composition.js';
