import type { ReportEventJournal } from '../event-sourcing/report-event-journal.js';

export const createInMemoryReportEventJournal = (): ReportEventJournal => {
  const streams = new Map<string, Awaited<ReturnType<ReportEventJournal['read']>>>();

  return {
    read: async (streamId) => [...(streams.get(streamId) ?? [])],
    append: async (input) => {
      const current = streams.get(input.streamId) ?? [];
      if (current.length !== input.expectedSequence) {
        throw new Error(
          `Event stream version conflict: expected ${input.expectedSequence}, actual ${current.length}`,
        );
      }
      streams.set(input.streamId, [...current, ...input.events]);
    },
  };
};
