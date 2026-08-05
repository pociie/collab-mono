import type { Report } from './report.js';
import type { ReportEvent } from './report-event.js';

type EventType = ReportEvent['type'];
type EventOf<K extends EventType> = Extract<ReportEvent, { type: K }>;
type ExistingReport = NonNullable<Report>;

type EventHandler<K extends EventType> = (
  state: Report | undefined,
  event: EventOf<K>,
) => Report;

type EventHandlerRegistry = {
  [K in EventType]: EventHandler<K>;
};

const requireState = (state: Report | undefined, type: EventType): ExistingReport => {
  if (!state) throw new Error(`Event "${type}" requires an initialized report.`);
  return state;
};

const replaceSession = (
  state: ExistingReport,
  sessionId: string,
  update: (session: ExistingReport['reviewSessions'][number]) => ExistingReport['reviewSessions'][number],
): ExistingReport => ({
  ...state,
  reviewSessions: state.reviewSessions.map((session) => (
    session.id === sessionId ? update(session) : session
  )),
});

const eventHandlers = {
  'report.initialized': (_state, event) => ({
    id: event.reportId,
    teamId: event.teamId,
    missionId: event.missionId,
    title: event.title,
    status: 'draft',
    sections: [],
    snapshots: [],
    reviewSessions: [],
    evidence: [],
    publications: [],
  }),
  'report.outline_captured': (state, event) => ({
    ...requireState(state, event.type),
    sections: event.sections,
  }),
  'workspace.workflow_snapshot_captured': (state, event) => ({
    ...requireState(state, event.type),
    snapshots: [...requireState(state, event.type).snapshots, event.snapshot],
  }),
  'workspace.result_submitted': (state, event) => ({
    ...requireState(state, event.type),
    status: 'in_workspace',
  }),
  'document.snapshot_captured': (state, event) => ({
    ...requireState(state, event.type),
    documentSnapshot: event.snapshot,
  }),
  'review.session_opened': (state, event) => ({
    ...requireState(state, event.type),
    status: 'reviewing',
    reviewSessions: [...requireState(state, event.type).reviewSessions, event.session],
  }),
  'review.feedback_recorded': (state, event) => replaceSession(
    requireState(state, event.type),
    event.sessionId,
    (session) => ({ ...session, feedback: [...session.feedback, event.feedback] }),
  ),
  'review.feedback_resolved': (state, event) => replaceSession(
    requireState(state, event.type),
    event.sessionId,
    (session) => ({
      ...session,
      feedback: session.feedback.map((feedback) => (
        feedback.id === event.feedbackId ? { ...feedback, status: 'resolved' } : feedback
      )),
    }),
  ),
  'review.decision_accepted': (state, event) => replaceSession(
    requireState(state, event.type),
    event.sessionId,
    (session) => ({ ...session, decisions: [...session.decisions, event.decision] }),
  ),
  'evidence.attached': (state, event) => ({
    ...requireState(state, event.type),
    evidence: [...requireState(state, event.type).evidence, event.evidence],
  }),
  'publication.prepared': (state, event) => ({
    ...requireState(state, event.type),
    status: 'publication_ready',
    publications: [...requireState(state, event.type).publications, event.publication],
  }),
  'publication.completed': (state, event) => ({
    ...requireState(state, event.type),
    status: 'published',
    publications: requireState(state, event.type).publications.map((publication) => (
      publication.id === event.publicationId
        ? { ...publication, status: 'completed', completedAt: event.completedAt, externalRef: event.externalRef }
        : publication
    )),
  }),
} satisfies EventHandlerRegistry;

export const evolveReport = (
  state: Report | undefined,
  event: ReportEvent,
): Report => {
  const apply = eventHandlers[event.type] as EventHandler<EventType>;
  return apply(state, event);
};

export const rehydrateReport = (events: ReportEvent[]): Report | undefined => (
  events.reduce<Report | undefined>(evolveReport, undefined)
);
