import { createReportCommandUseCases } from '../application/use-cases/create-report-command-use-cases.js';
import { createDeployMissionReportUseCase } from '../application/use-cases/deploy-mission-report-use-case.js';
import { createReadReportUseCase } from '../application/use-cases/read-report-use-case.js';
import type { DeployMissionReport } from '../application/ports/inbound/deploy-mission-report.js';
import type { ReportCommandPort } from '../application/ports/inbound/report-command-port.js';
import type { ReportReaderPort } from '../application/ports/inbound/report-reader-port.js';
import type { Clock } from '../application/ports/outbound/clock.js';
import { createEventSourcedReportRepository } from '../adapters/outbound/event-sourcing/event-sourced-report-repository.js';
import type { EventIdGenerator } from '../adapters/outbound/event-sourcing/event-id-generator.js';
import type { ReportEventJournal } from '../adapters/outbound/event-sourcing/report-event-journal.js';
import { createSequenceIdGenerator } from '../adapters/outbound/memory/create-sequence-id-generator.js';
import { createInMemoryReportEventJournal } from '../adapters/outbound/memory/in-memory-report-event-journal.js';
import { systemClock } from '../adapters/outbound/memory/system-clock.js';

export type ReportComposition = {
  commands: ReportCommandPort;
  reader: ReportReaderPort;
  deployMission: DeployMissionReport;
};

export const createReportComposition = (deps: {
  journal: ReportEventJournal;
  ids?: EventIdGenerator;
  clock?: Clock;
}): ReportComposition => {
  const ids = deps.ids ?? createSequenceIdGenerator();
  const clock = deps.clock ?? systemClock;
  const repository = createEventSourcedReportRepository({ journal: deps.journal, ids, clock });
  const commands = createReportCommandUseCases({ repository, clock });
  return {
    commands,
    reader: createReadReportUseCase({ repository }),
    deployMission: createDeployMissionReportUseCase({ commands, clock }),
  };
};

export const createInMemoryReportComposition = (): ReportComposition & {
  journal: ReportEventJournal;
} => {
  const journal = createInMemoryReportEventJournal();
  return {
    journal,
    ...createReportComposition({ journal }),
  };
};

export type { ReportEventJournal, EventIdGenerator };
