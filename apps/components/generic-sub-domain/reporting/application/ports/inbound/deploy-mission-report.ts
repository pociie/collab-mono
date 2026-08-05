import type { DocumentSnapshot } from '../../../domain/tracking/document-snapshot.js';
import type { ReportActor, ReportRecord } from '../outbound/report-repository.js';

export type DeployMissionReportSectionInput = {
  id: string;
  goalId: string;
  title: string;
  summary: string;
  order?: number;
};

export type DeployMissionReportDocumentSnapshotInput = Omit<
  DocumentSnapshot,
  'reportId' | 'missionId' | 'capturedAt'
>;

export type DeployMissionReportCommand = {
  reportId: string;
  teamId: string;
  missionId: string;
  title: string;
  actor: ReportActor;
  sections: DeployMissionReportSectionInput[];
  documentSnapshot?: DeployMissionReportDocumentSnapshotInput;
};

export interface DeployMissionReport {
  execute(command: DeployMissionReportCommand): Promise<ReportRecord>;
}
