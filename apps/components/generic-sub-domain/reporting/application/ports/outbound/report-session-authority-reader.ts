import type { ReportSubject } from '../../../domain/report/report-authorization.js';

export interface ReportSessionAuthorityReader {
  read(opaqueSession: string): Promise<ReportSubject | undefined>;
}
