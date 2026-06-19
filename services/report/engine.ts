// Composition Root
// adapter → application → domain 의존 방향을 외부에서 조립하는 유일한 장소
// 외부 소비자는 이 파일과 index.ts 두 진입점만 참조한다

import { createInMemoryReportEventJournal } from './adapters/outbound/memory/in-memory-report-event-journal.js';
import { createSequenceIdGenerator } from './adapters/outbound/memory/create-sequence-id-generator.js';
import { systemClock } from './adapters/outbound/memory/system-clock.js';
import { createEventSourcedReportRepository } from './adapters/outbound/event-sourcing/event-sourced-report-repository.js';
import { createReportCommandUseCases } from './application/use-cases/create-report-command-use-cases.js';
import { createReadReportUseCase } from './application/use-cases/read-report-use-case.js';
import type { ReportCommandPort } from './application/ports/inbound/report-command-port.js';
import type { ReportReaderPort } from './application/ports/inbound/report-reader-port.js';
import type { Clock } from './application/ports/outbound/clock.js';
import type { ReportEventJournal } from './adapters/outbound/event-sourcing/report-event-journal.js';
import type { EventIdGenerator } from './adapters/outbound/event-sourcing/event-id-generator.js';

export type ReportComposition = {
  commands: ReportCommandPort;
  reader: ReportReaderPort;
};

// In-Memory 기본값으로 조립 — 프로토타입·테스트·로컬 실행용
// journal을 함께 반환하는 이유: services/tracker가 ReportReaderPort를 통해 접근하며,
// seed 데이터 주입이나 통합 테스트에서 저널을 직접 참조해야 하는 경우를 위한 escape hatch다
export const createInMemoryReportComposition = (): ReportComposition & {
  journal: ReportEventJournal;
} => {
  const journal = createInMemoryReportEventJournal();
  const ids = createSequenceIdGenerator();
  const repository = createEventSourcedReportRepository({ journal, ids, clock: systemClock });
  return {
    journal,
    commands: createReportCommandUseCases({ repository, clock: systemClock }),
    reader: createReadReportUseCase({ repository }),
  };
};

// 외부 저널 주입 — 커스텀 영속성 전략 또는 테스트 격리가 필요한 경우
export const createReportComposition = (deps: {
  journal: ReportEventJournal;
  ids?: EventIdGenerator;
  clock?: Clock;
}): ReportComposition => {
  const ids = deps.ids ?? createSequenceIdGenerator();
  const clock = deps.clock ?? systemClock;
  const repository = createEventSourcedReportRepository({ journal: deps.journal, ids, clock });
  return {
    commands: createReportCommandUseCases({ repository, clock }),
    reader: createReadReportUseCase({ repository }),
  };
};

export type { ReportEventJournal, EventIdGenerator };
