import type { ReportRecord } from '../../../application/ports/outbound/report-repository.js';
import type { ReportUiState } from './report-ui-state.js';

export const selectReportUiState = (record: ReportRecord): ReportUiState => ({
  report: record.report,
  revision: record.revision,
  openFeedbackCount: record.report.reviewSessions
    .flatMap(session => session.feedback)
    .filter(feedback => feedback.status === 'open')
    .length,
  acceptedDecisionCount: record.report.reviewSessions
    .flatMap(session => session.decisions)
    .filter(decision => decision.status === 'accepted')
    .length,
});

