import type { Evidence } from '../../../domain/evidence/evidence.js';
import type { PublicationTarget } from '../../../domain/publication/publication-package.js';
import type { ReportSection } from '../../../domain/report/report-section.js';
import type { DocumentSnapshot } from '../../../domain/tracking/document-snapshot.js';
import type { WorkSnapshot } from '../../../domain/workspace/work-snapshot.js';
import type { ReportActor, ReportRecord } from '../outbound/report-repository.js';

export type InitializeReportCommand = {
  reportId: string;
  teamId: string;
  missionId: string;
  title: string;
  actor: ReportActor;
};

export type CaptureReportOutlineCommand = {
  reportId: string;
  sections: ReportSection[];
  actor: ReportActor;
};

export type CaptureWorkflowSnapshotCommand = {
  reportId: string;
  snapshot: WorkSnapshot;
  actor: ReportActor;
};

export type SubmitWorkspaceResultCommand = {
  reportId: string;
  actor: ReportActor;
};

export type OpenReviewSessionCommand = {
  reportId: string;
  sessionId: string;
  actor: ReportActor;
};

export type RecordFeedbackCommand = {
  reportId: string;
  sessionId: string;
  feedbackId: string;
  sectionId: string;
  goalId?: string;
  adjustmentRequestId?: string;
  authorId: string;
  quote?: string;
  body: string;
  actor: ReportActor;
};

export type ResolveFeedbackCommand = {
  reportId: string;
  sessionId: string;
  feedbackId: string;
  resolvedAt?: string;
  actor: ReportActor;
};

export type AcceptDecisionCommand = {
  reportId: string;
  sessionId: string;
  decisionId: string;
  sectionId: string;
  goalId: string;
  adjustmentRequestId?: string;
  selectedOptionIds: string[];
  rationale?: string;
  actor: ReportActor;
};

export type AttachEvidenceCommand = {
  reportId: string;
  evidence: Evidence;
  actor: ReportActor;
};

export type PreparePublicationCommand = {
  reportId: string;
  publicationId: string;
  target: PublicationTarget;
  evidenceIds: string[];
  actor: ReportActor;
};

export type CompletePublicationCommand = {
  reportId: string;
  publicationId: string;
  externalRef?: string;
  actor: ReportActor;
};

export type CaptureDocumentSnapshotCommand = {
  reportId:  string;
  snapshot:  DocumentSnapshot;
  actor:     ReportActor;
};

export interface ReportCommandPort {
  initialize(command: InitializeReportCommand): Promise<ReportRecord>;
  captureOutline(command: CaptureReportOutlineCommand): Promise<ReportRecord>;
  captureWorkflowSnapshot(command: CaptureWorkflowSnapshotCommand): Promise<ReportRecord>;
  submitWorkspaceResult(command: SubmitWorkspaceResultCommand): Promise<ReportRecord>;
  openReviewSession(command: OpenReviewSessionCommand): Promise<ReportRecord>;
  recordFeedback(command: RecordFeedbackCommand): Promise<ReportRecord>;
  resolveFeedback(command: ResolveFeedbackCommand): Promise<ReportRecord>;
  acceptDecision(command: AcceptDecisionCommand): Promise<ReportRecord>;
  attachEvidence(command: AttachEvidenceCommand): Promise<ReportRecord>;
  preparePublication(command: PreparePublicationCommand): Promise<ReportRecord>;
  completePublication(command: CompletePublicationCommand): Promise<ReportRecord>;
  captureDocumentSnapshot(command: CaptureDocumentSnapshotCommand): Promise<ReportRecord>;
}
