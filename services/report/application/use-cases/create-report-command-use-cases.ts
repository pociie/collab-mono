import {
  acceptDecision,
  attachEvidence,
  captureReportOutline,
  captureWorkflowSnapshot,
  completePublication,
  initializeReport,
  openReviewSession,
  preparePublication,
  recordFeedback,
  resolveFeedback,
  submitWorkspaceResult,
} from '../../domain/report/decide-report.js';
import type { Clock } from '../ports/outbound/clock.js';
import type { ReportActor, ReportRecord, ReportRepository } from '../ports/outbound/report-repository.js';
import type { ReportCommandPort } from '../ports/inbound/report-command-port.js';

export const createReportCommandUseCases = (deps: {
  repository: ReportRepository;
  clock: Clock;
}): ReportCommandPort => {
  const load = async (reportId: string): Promise<ReportRecord> => {
    const loaded = await deps.repository.load(reportId);
    if (!loaded.report) throw new Error(`Report not found: ${reportId}`);
    return { report: loaded.report, revision: loaded.revision };
  };

  const save = (
    record: ReportRecord,
    actor: ReportActor,
    events: Parameters<ReportRepository['save']>[0]['events'],
  ): Promise<ReportRecord> => deps.repository.save({
    reportId: record.report.id,
    expectedRevision: record.revision,
    actor,
    events,
  });

  return {
    initialize: async (command) => {
      const loaded = await deps.repository.load(command.reportId);
      if (loaded.report) throw new Error(`Report already exists: ${command.reportId}`);
      return deps.repository.save({
        reportId: command.reportId,
        expectedRevision: loaded.revision,
        actor: command.actor,
        events: initializeReport(command),
      });
    },
    captureOutline: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, captureReportOutline(record.report, command.sections));
    },
    captureWorkflowSnapshot: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, captureWorkflowSnapshot(record.report, command.snapshot));
    },
    submitWorkspaceResult: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, submitWorkspaceResult(record.report));
    },
    openReviewSession: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, openReviewSession(record.report, {
        id: command.sessionId,
        status: 'open',
        openedAt: deps.clock.now(),
        feedback: [],
        decisions: [],
      }));
    },
    recordFeedback: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, recordFeedback(record.report, command.sessionId, {
        id: command.feedbackId,
        sectionId: command.sectionId,
        goalId: command.goalId,
        adjustmentRequestId: command.adjustmentRequestId,
        authorId: command.authorId,
        quote: command.quote,
        body: command.body,
        status: 'open',
        createdAt: deps.clock.now(),
      }));
    },
    resolveFeedback: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, resolveFeedback(
        record.report,
        command.sessionId,
        command.feedbackId,
        command.resolvedAt ?? deps.clock.now(),
      ));
    },
    acceptDecision: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, acceptDecision(record.report, command.sessionId, {
        id: command.decisionId,
        sectionId: command.sectionId,
        goalId: command.goalId,
        adjustmentRequestId: command.adjustmentRequestId,
        selectedOptionIds: command.selectedOptionIds,
        rationale: command.rationale,
        status: 'accepted',
        decidedAt: deps.clock.now(),
      }));
    },
    attachEvidence: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, attachEvidence(record.report, command.evidence));
    },
    preparePublication: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, preparePublication(record.report, {
        id: command.publicationId,
        target: command.target,
        evidenceIds: command.evidenceIds,
        status: 'prepared',
        preparedAt: deps.clock.now(),
      }));
    },
    completePublication: async (command) => {
      const record = await load(command.reportId);
      return save(record, command.actor, completePublication(
        record.report,
        command.publicationId,
        deps.clock.now(),
        command.externalRef,
      ));
    },

    captureDocumentSnapshot: async (command) => {
      const record = await load(command.reportId);
      // 스냅샷은 이벤트 소싱 흐름 밖에서 record에 직접 첨부한다.
      // 이후 stable 도메인 이벤트로 마이그레이션 예정.
      return { ...record, documentSnapshot: command.snapshot };
    },
  };
};
