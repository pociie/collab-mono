import { rehydrateReport } from '../../../domain/report/evolve-report.js';
import type { Report } from '../../../domain/report/report.js';
import type { EventEnvelope } from './event-envelope.js';
import { validateEventStream } from './validate-event-stream.js';

export const replayReport = (events: EventEnvelope[]): Report | undefined => {
  validateEventStream(events);
  return rehydrateReport(events.map((event) => event.payload));
};
