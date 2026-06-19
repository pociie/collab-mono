import type { Report } from '../../../domain/report/report.js';
import type { ReportEvent } from '../../../domain/report/report-event.js';
import type { DocumentSnapshot } from '../../../domain/tracking/document-snapshot.js';

export type ReportActor = {
  kind: 'user' | 'agent' | 'system';
  id: string;
};

export type ReportRecord = {
  report: Report;
  revision: number;
  documentSnapshot?: DocumentSnapshot;
};

export type LoadedReportRecord = {
  report?: Report;
  revision: number;
};

export type SaveReportEventsInput = {
  reportId: string;
  expectedRevision: number;
  actor: ReportActor;
  events: ReportEvent[];
};

export interface ReportRepository {
  load(reportId: string): Promise<LoadedReportRecord>;
  save(input: SaveReportEventsInput): Promise<ReportRecord>;
}
