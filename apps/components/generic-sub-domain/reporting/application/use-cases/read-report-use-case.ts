import type { ReportReaderPort } from '../ports/inbound/report-reader-port.js';
import type { ReportRepository } from '../ports/outbound/report-repository.js';

export const createReadReportUseCase = (deps: {
  repository: ReportRepository;
}): ReportReaderPort => ({
  read: async (reportId) => {
    const loaded = await deps.repository.load(reportId);
    return loaded.report ? { report: loaded.report, revision: loaded.revision } : undefined;
  },
});
