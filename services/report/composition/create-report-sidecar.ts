import { createReportCommandUseCases } from '../application/use-cases/create-report-command-use-cases.js';
import { createReadReportUseCase } from '../application/use-cases/read-report-use-case.js';
import type { Clock } from '../application/ports/outbound/clock.js';
import { createEventSourcedReportRepository } from '../adapters/outbound/event-sourcing/event-sourced-report-repository.js';
import type { EventIdGenerator } from '../adapters/outbound/event-sourcing/event-id-generator.js';
import type { ReportEventJournal } from '../adapters/outbound/event-sourcing/report-event-journal.js';

export const createReportSidecar = (deps: {
  journal: ReportEventJournal;
  ids: EventIdGenerator;
  clock: Clock;
}) => {
  const repository = createEventSourcedReportRepository(deps);
  return {
    commands: createReportCommandUseCases({ repository, clock: deps.clock }),
    reader: createReadReportUseCase({ repository }),
  };
};
