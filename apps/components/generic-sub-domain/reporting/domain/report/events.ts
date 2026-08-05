import type { ReportSection } from './report-section.js';

export type ReportInitialized = {
  type: 'report.initialized';
  reportId: string;
  teamId: string;
  missionId: string;
  title: string;
};

export type ReportOutlineCaptured = {
  type: 'report.outline_captured';
  sections: ReportSection[];
};

export type ReportLifecycleEvent =
  | ReportInitialized
  | ReportOutlineCaptured;
