import type { ReportEvent } from '../../../domain/report/report-event.js';
import type { ReportActor } from '../../../application/ports/outbound/report-repository.js';

export type EventEnvelope<E extends ReportEvent = ReportEvent> = {
  eventId: string;
  streamId: string;
  sequence: number;
  occurredAt: string;
  schemaVersion: number;
  actor: ReportActor;
  payload: E;
};
