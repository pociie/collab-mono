import type { ReportRecord } from '../outbound/report-repository.js';

export interface ReportReaderPort {
  read(reportId: string): Promise<ReportRecord | undefined>;
}
