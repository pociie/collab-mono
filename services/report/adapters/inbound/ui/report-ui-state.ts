import type { Report } from '../../../domain/report/report.js';

export type ReportUiState = {
  report: Report;
  revision: number;
  openFeedbackCount: number;
  acceptedDecisionCount: number;
};

