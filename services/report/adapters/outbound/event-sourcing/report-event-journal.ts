import type { EventEnvelope } from './event-envelope.js';

export type AppendReportEventJournalInput = {
  streamId: string;
  expectedSequence: number;
  events: EventEnvelope[];
};

export interface ReportEventJournal {
  read(streamId: string): Promise<EventEnvelope[]>;
  append(input: AppendReportEventJournalInput): Promise<void>;
}
