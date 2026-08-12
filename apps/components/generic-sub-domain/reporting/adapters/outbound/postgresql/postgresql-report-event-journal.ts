import type { PrismaClient } from '../../../generated/prisma/client.js';
import type {
  AppendReportEventJournalInput,
  ReportEventJournal,
} from '../event-sourcing/report-event-journal.js';
import {
  assertAppendEnvelope,
  decodeEventEnvelope,
  encodeEventEnvelope,
} from './report-event-envelope-codec.js';

const assertAppendInput = (input: AppendReportEventJournalInput): void => {
  if (!Number.isInteger(input.expectedSequence) || input.expectedSequence < 0) {
    throw new Error('Expected report event sequence must be a non-negative integer');
  }

  input.events.forEach((event, index) => {
    assertAppendEnvelope(event, input.streamId, input.expectedSequence + index + 1);
  });
};

export class PostgresqlReportEventJournal implements ReportEventJournal {
  constructor(private readonly client: PrismaClient) {}

  async read(streamId: string) {
    const records = await this.client.reportEventRecord.findMany({
      where: { streamId },
      orderBy: { sequence: 'asc' },
      select: {
        eventId: true,
        streamId: true,
        sequence: true,
        occurredAt: true,
        envelope: true,
      },
    });

    return records.map((record, index) => {
      const expectedSequence = index + 1;
      if (record.sequence !== expectedSequence) {
        throw new Error(
          `Invalid persisted report event sequence: expected ${expectedSequence}, actual ${record.sequence}`,
        );
      }
      return decodeEventEnvelope(record);
    });
  }

  async append(input: AppendReportEventJournalInput): Promise<void> {
    assertAppendInput(input);
    const records = input.events.map(event => ({
      eventId: event.eventId,
      streamId: event.streamId,
      sequence: event.sequence,
      occurredAt: new Date(event.occurredAt),
      envelope: encodeEventEnvelope(event),
    }));

    await this.client.$transaction(async transaction => {
      await transaction.reportStream.upsert({
        where: { streamId: input.streamId },
        create: { streamId: input.streamId, revision: 0 },
        update: {},
      });

      const advanced = await transaction.reportStream.updateMany({
        where: {
          streamId: input.streamId,
          revision: input.expectedSequence,
        },
        data: {
          revision: { increment: records.length },
        },
      });

      if (advanced.count !== 1) {
        const current = await transaction.reportStream.findUnique({
          where: { streamId: input.streamId },
          select: { revision: true },
        });
        throw new Error(
          `Event stream version conflict: expected ${input.expectedSequence}, actual ${current?.revision ?? 0}`,
        );
      }

      if (records.length > 0) {
        await transaction.reportEventRecord.createMany({ data: records });
      }
    });
  }
}

export const createPostgresqlReportEventJournal = (client: PrismaClient): ReportEventJournal =>
  new PostgresqlReportEventJournal(client);
