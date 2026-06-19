import type { Clock } from '../../../application/ports/outbound/clock.js';
import type {
  ReportRecord,
  ReportRepository,
  SaveReportEventsInput,
} from '../../../application/ports/outbound/report-repository.js';
import type { EventEnvelope } from './event-envelope.js';
import type { EventIdGenerator } from './event-id-generator.js';
import type { ReportEventJournal } from './report-event-journal.js';
import { replayReport } from './replay-report.js';
import { reportStreamId } from './report-stream-id.js';

export const createEventSourcedReportRepository = (deps: {
  journal: ReportEventJournal;
  ids: EventIdGenerator;
  clock: Clock;
}): ReportRepository => {
  const load: ReportRepository['load'] = async (reportId) => {
    const events = await deps.journal.read(reportStreamId(reportId));
    return {
      report: replayReport(events),
      revision: events.length,
    };
  };

  return {
    load,
    save: async (input: SaveReportEventsInput): Promise<ReportRecord> => {
      const streamId = reportStreamId(input.reportId);
      const occurredAt = deps.clock.now();
      const events = input.events.map<EventEnvelope>((payload, index) => ({
        eventId: deps.ids.next('event'),
        streamId,
        sequence: input.expectedRevision + index + 1,
        occurredAt,
        schemaVersion: 1,
        actor: input.actor,
        payload,
      }));
      await deps.journal.append({
        streamId,
        expectedSequence: input.expectedRevision,
        events,
      });
      const loaded = await load(input.reportId);
      if (!loaded.report) throw new Error(`Report stream did not produce a report: ${input.reportId}`);
      return { report: loaded.report, revision: loaded.revision };
    },
  };
};
