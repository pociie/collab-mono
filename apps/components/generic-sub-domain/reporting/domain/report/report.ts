import type { Evidence } from '../evidence/evidence.js';
import type { PublicationPackage } from '../publication/publication-package.js';
import type { ReviewSession } from '../review/review-session.js';
import type { DocumentSnapshot } from '../tracking/document-snapshot.js';
import type { WorkSnapshot } from '../workspace/work-snapshot.js';
import type { ReportSection } from './report-section.js';

export type ReportStatus =
  | 'draft'
  | 'in_workspace'
  | 'reviewing'
  | 'publication_ready'
  | 'published';

export type Report = {
  id: string;
  teamId: string;
  missionId: string;
  title: string;
  status: ReportStatus;
  sections: ReportSection[];
  snapshots: WorkSnapshot[];
  reviewSessions: ReviewSession[];
  evidence: Evidence[];
  publications: PublicationPackage[];
  documentSnapshot?: DocumentSnapshot;
};
