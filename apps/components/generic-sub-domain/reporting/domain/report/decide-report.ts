import type { Evidence } from '../evidence/evidence.js';
import type { PublicationPackage } from '../publication/publication-package.js';
import type { DecisionRecord } from '../review/decision-record.js';
import type { Feedback } from '../review/feedback.js';
import type { ReviewSession } from '../review/review-session.js';
import type { DocumentSnapshot } from '../tracking/document-snapshot.js';
import type { WorkSnapshot } from '../workspace/work-snapshot.js';
import type { Report } from './report.js';
import type { ReportEvent } from './report-event.js';
import type { ReportSection } from './report-section.js';

const requireSession = (report: Report, sessionId: string): ReviewSession => {
  const session = report.reviewSessions.find((item) => item.id === sessionId);
  if (!session) throw new Error(`Review session not found: ${sessionId}`);
  return session;
};

export const initializeReport = (input: {
  reportId: string;
  teamId: string;
  missionId: string;
  title: string;
}): ReportEvent[] => [{
  type: 'report.initialized',
  ...input,
}];

export const captureReportOutline = (
  _report: Report,
  sections: ReportSection[],
): ReportEvent[] => [{
  type: 'report.outline_captured',
  sections,
}];

export const captureWorkflowSnapshot = (
  _report: Report,
  snapshot: WorkSnapshot,
): ReportEvent[] => [{
  type: 'workspace.workflow_snapshot_captured',
  snapshot,
}];

export const submitWorkspaceResult = (
  _report: Report,
): ReportEvent[] => [{
  type: 'workspace.result_submitted',
}];

export const captureDocumentSnapshot = (
  _report: Report,
  snapshot: DocumentSnapshot,
): ReportEvent[] => [{
  type: 'document.snapshot_captured',
  snapshot,
}];

export const openReviewSession = (
  report: Report,
  session: ReviewSession,
): ReportEvent[] => {
  if (report.reviewSessions.some((item) => item.id === session.id)) {
    throw new Error(`Review session already exists: ${session.id}`);
  }
  return [{ type: 'review.session_opened', session }];
};

export const recordFeedback = (
  report: Report,
  sessionId: string,
  feedback: Feedback,
): ReportEvent[] => {
  const session = requireSession(report, sessionId);
  if (session.feedback.some((item) => item.id === feedback.id)) {
    throw new Error(`Feedback already exists: ${feedback.id}`);
  }
  return [{ type: 'review.feedback_recorded', sessionId, feedback }];
};

export const resolveFeedback = (
  report: Report,
  sessionId: string,
  feedbackId: string,
  resolvedAt: string,
): ReportEvent[] => {
  const session = requireSession(report, sessionId);
  if (!session.feedback.some((item) => item.id === feedbackId)) {
    throw new Error(`Feedback not found: ${feedbackId}`);
  }
  return [{ type: 'review.feedback_resolved', sessionId, feedbackId, resolvedAt }];
};

export const acceptDecision = (
  report: Report,
  sessionId: string,
  decision: DecisionRecord,
): ReportEvent[] => {
  const session = requireSession(report, sessionId);
  if (session.decisions.some((item) => item.id === decision.id)) {
    throw new Error(`Decision already exists: ${decision.id}`);
  }
  if (decision.selectedOptionIds.length === 0) {
    throw new Error('Accepted decision requires at least one selected option.');
  }
  return [{ type: 'review.decision_accepted', sessionId, decision }];
};

export const attachEvidence = (
  report: Report,
  evidence: Evidence,
): ReportEvent[] => {
  if (report.evidence.some((item) => item.id === evidence.id)) {
    throw new Error(`Evidence already exists: ${evidence.id}`);
  }
  return [{ type: 'evidence.attached', evidence }];
};

export const preparePublication = (
  report: Report,
  publication: PublicationPackage,
): ReportEvent[] => {
  if (report.publications.some((item) => item.id === publication.id)) {
    throw new Error(`Publication already exists: ${publication.id}`);
  }
  return [{ type: 'publication.prepared', publication }];
};

export const completePublication = (
  report: Report,
  publicationId: string,
  completedAt: string,
  externalRef?: string,
): ReportEvent[] => {
  if (!report.publications.some((item) => item.id === publicationId)) {
    throw new Error(`Publication not found: ${publicationId}`);
  }
  return [{ type: 'publication.completed', publicationId, completedAt, externalRef }];
};
