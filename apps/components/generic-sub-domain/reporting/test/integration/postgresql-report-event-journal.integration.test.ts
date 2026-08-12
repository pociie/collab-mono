import type { INestApplicationContext } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PostgresqlReportEventJournal } from '../../adapters/outbound/postgresql/postgresql-report-event-journal.js';
import { createUuidEventIdGenerator } from '../../adapters/outbound/postgresql/uuid-event-id-generator.js';
import type { EventEnvelope } from '../../adapters/outbound/event-sourcing/event-envelope.js';
import { ReportingPrismaClientService } from '../../composition/runtime/reporting-prisma-client.service.js';
import type { ReportEvent } from '../../domain/report/report-event.js';
import {
  PostgresqlTestEnvironment,
  POSTGRESQL_TEST_IMAGE,
} from '../support/postgresql-test-environment.js';

const packageRoot = fileURLToPath(new URL('../../', import.meta.url));
const occurredAt = '2026-08-12T00:00:00.000Z';
const initialMigration = '20260812000000_init_reporting_event_store';

describe('PostgreSQL report event journal', () => {
  let environment: PostgresqlTestEnvironment;

  beforeAll(async () => {
    environment = await PostgresqlTestEnvironment.start(packageRoot);
  }, 120_000);

  beforeEach(async () => {
    await environment.reset();
    await environment.assertClean();
  });

  afterEach(async () => {
    await environment.reset();
    await environment.assertClean();
  });

  afterAll(async () => {
    await environment?.stop();
  });

  it('deploys the committed migration into an empty PostgreSQL schema', () => {
    expect(environment.observation).toMatchObject({
      image: POSTGRESQL_TEST_IMAGE,
      emptySchemaTableCount: 0,
      appliedMigrationNames: [initialMigration],
    });
    expect(environment.observation.containerStartupMilliseconds).toBeGreaterThan(0);
    expect(environment.observation.migrationMilliseconds).toBeGreaterThan(0);
  });

  it('round-trips every supported event variant in contiguous order', async () => {
    const journal = new PostgresqlReportEventJournal(environment.client());
    const events = eventFixtures().map((payload, index) =>
      envelope('report:all-events', index + 1, payload),
    );

    expect(await journal.read('report:missing')).toEqual([]);
    await journal.append({ streamId: 'report:all-events', expectedSequence: 0, events });

    await expect(journal.read('report:all-events')).resolves.toEqual(events);
    await expect(
      environment.client().reportStream.findUniqueOrThrow({
        where: { streamId: 'report:all-events' },
        select: { revision: true },
      }),
    ).resolves.toEqual({ revision: 12 });
  });

  it('preserves matching empty appends and rejects stale empty appends', async () => {
    const journal = new PostgresqlReportEventJournal(environment.client());
    const first = envelope('report:empty', 1, eventFixtures()[0]!);
    await journal.append({ streamId: 'report:empty', expectedSequence: 0, events: [first] });

    await expect(
      journal.append({
        streamId: 'report:empty',
        expectedSequence: 1,
        events: [],
      }),
    ).resolves.toBeUndefined();
    await expect(
      journal.append({
        streamId: 'report:empty',
        expectedSequence: 0,
        events: [],
      }),
    ).rejects.toThrow('Event stream version conflict: expected 0, actual 1');
    await expect(journal.read('report:empty')).resolves.toEqual([first]);
  });

  it('allows exactly one concurrent writer at a shared expected revision', async () => {
    const journal = new PostgresqlReportEventJournal(environment.client());
    const attempts = await Promise.allSettled([
      journal.append({
        streamId: 'report:race',
        expectedSequence: 0,
        events: [envelope('report:race', 1, eventFixtures()[0]!)],
      }),
      journal.append({
        streamId: 'report:race',
        expectedSequence: 0,
        events: [envelope('report:race', 1, eventFixtures()[0]!)],
      }),
    ]);

    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(attempts.filter(result => result.status === 'rejected')).toHaveLength(1);
    await expect(journal.read('report:race')).resolves.toHaveLength(1);
  });

  it('rolls back revision and rows when a batch contains a duplicate event id', async () => {
    const journal = new PostgresqlReportEventJournal(environment.client());
    const first = envelope('report:rollback', 1, eventFixtures()[0]!);
    await journal.append({ streamId: 'report:rollback', expectedSequence: 0, events: [first] });
    const duplicateId = randomUUID();

    await expect(
      journal.append({
        streamId: 'report:rollback',
        expectedSequence: 1,
        events: [
          envelope('report:rollback', 2, eventFixtures()[1]!, duplicateId),
          envelope('report:rollback', 3, eventFixtures()[2]!, duplicateId),
        ],
      }),
    ).rejects.toThrow();
    await expect(journal.read('report:rollback')).resolves.toEqual([first]);
    await expect(
      environment.client().reportStream.findUniqueOrThrow({
        where: { streamId: 'report:rollback' },
        select: { revision: true },
      }),
    ).resolves.toEqual({ revision: 1 });
  });

  it('enforces PostgreSQL sequence and envelope constraints', async () => {
    await environment.client().reportStream.create({
      data: { streamId: 'report:constraints' },
    });
    const invalidSequence = envelope('report:constraints', 0, eventFixtures()[0]!);
    await expect(
      environment
        .client()
        .$executeRawUnsafe(
          'INSERT INTO "report_events" ("event_id", "stream_id", "sequence", "occurred_at", "envelope") VALUES ($1::uuid, $2, $3, $4::timestamptz, $5::jsonb)',
          invalidSequence.eventId,
          invalidSequence.streamId,
          invalidSequence.sequence,
          invalidSequence.occurredAt,
          JSON.stringify(invalidSequence),
        ),
    ).rejects.toThrow(/report_events_sequence_positive/);

    const unsupportedSchema = {
      ...envelope('report:constraints', 1, eventFixtures()[0]!),
      schemaVersion: 2,
    };
    await expect(
      environment
        .client()
        .$executeRawUnsafe(
          'INSERT INTO "report_events" ("event_id", "stream_id", "sequence", "occurred_at", "envelope") VALUES ($1::uuid, $2, $3, $4::timestamptz, $5::jsonb)',
          unsupportedSchema.eventId,
          unsupportedSchema.streamId,
          unsupportedSchema.sequence,
          unsupportedSchema.occurredAt,
          JSON.stringify(unsupportedSchema),
        ),
    ).rejects.toThrow(/report_events_envelope_schema_version_supported/);
  });

  it('fails closed for malformed persisted JSON and survives a client restart', async () => {
    const journal = new PostgresqlReportEventJournal(environment.client());
    const first = envelope('report:restart', 1, eventFixtures()[0]!);
    const second = envelope('report:restart', 2, eventFixtures()[1]!);
    await journal.append({
      streamId: 'report:restart',
      expectedSequence: 0,
      events: [first, second],
    });

    await environment.restartDatabaseService();
    const restartedJournal = new PostgresqlReportEventJournal(environment.client());
    await expect(restartedJournal.read('report:restart')).resolves.toEqual([first, second]);

    const malformed = { ...first, payload: { type: 'report.unknown' } };
    await environment
      .client()
      .$executeRawUnsafe(
        'UPDATE "report_events" SET "envelope" = $1::jsonb WHERE "event_id" = $2::uuid',
        JSON.stringify(malformed),
        first.eventId,
      );
    await expect(restartedJournal.read('report:restart')).rejects.toThrow(
      'Malformed persisted report event envelope',
    );

    const idsBeforeRestart = [
      createUuidEventIdGenerator().next('report-event'),
      createUuidEventIdGenerator().next('report-event'),
    ];
    expect(new Set(idsBeforeRestart).size).toBe(2);
    expect(idsBeforeRestart.every(id => /^[0-9a-f-]{36}$/i.test(id))).toBe(true);
  });

  it('creates one client per Nest application-scoped provider instance', async () => {
    const options = reportingRuntimeOptions(environment.connectionString());
    const first = new ReportingPrismaClientService(options);
    const second = new ReportingPrismaClientService(options);
    try {
      expect(first.client()).not.toBe(second.client());
      await Promise.all([first.onModuleInit(), second.onModuleInit()]);
      await expect(Promise.all([first.isReady(), second.isReady()])).resolves.toEqual([true, true]);
    } finally {
      await Promise.all([first.onApplicationShutdown(), second.onApplicationShutdown()]);
    }
  });

  it('boots the Nest composition with the explicit PostgreSQL adapter', async () => {
    const runtimeEnvironment = {
      NODE_ENV: 'test',
      REPORTING_PERSISTENCE_DRIVER: 'postgresql',
      DATABASE_URL: environment.connectionString(),
      REPORTING_DATABASE_POOL_MAX: '5',
      COLLAB_TRUSTED_ORIGINS: 'https://collab.example',
      TEAM_SERVICE_URL: 'https://admin.internal',
      COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: JSON.stringify([
        {
          serviceId: 'report-integration',
          token: 's'.repeat(48),
          capabilities: ['report:read', 'report:write'],
        },
      ]),
    } as const;
    const previous = Object.fromEntries(
      Object.keys(runtimeEnvironment).map(key => [key, process.env[key]]),
    );
    Object.assign(process.env, runtimeEnvironment);
    let application: INestApplicationContext | undefined;

    try {
      const [{ NestFactory }, { AppModule }, { REPORT_COMMANDS }] = await Promise.all([
        import('@nestjs/core'),
        import('../../app.module.js'),
        import('../../providers/report.tokens.js'),
      ]);
      application = await NestFactory.createApplicationContext(AppModule, { logger: false });
      const commands = application.get<{
        initialize(input: {
          reportId: string;
          teamId: string;
          missionId: string;
          title: string;
          actor: { id: string; kind: 'system' };
        }): Promise<{ revision: number }>;
      }>(REPORT_COMMANDS);

      await expect(
        commands.initialize({
          reportId: 'nest-composition',
          teamId: 'team-1',
          missionId: 'mission-1',
          title: 'Nest PostgreSQL',
          actor: { id: 'integration-test', kind: 'system' },
        }),
      ).resolves.toMatchObject({ revision: 1 });
      await application.close();
      application = undefined;

      await expect(
        new PostgresqlReportEventJournal(environment.client()).read('report:nest-composition'),
      ).resolves.toHaveLength(1);
    } finally {
      await application?.close();
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});

function reportingRuntimeOptions(
  url: string,
): ConstructorParameters<typeof ReportingPrismaClientService>[0] {
  return {
    nodeEnvironment: 'test',
    http: { port: 3004 },
    grpc: { url: '0.0.0.0:5001' },
    persistence: {
      driver: 'postgresql',
      database: {
        url,
        poolMax: 5,
        connectionTimeoutMillis: 5_000,
        idleTimeoutMillis: 10_000,
      },
    },
    security: {
      trustedOrigins: ['https://collab.example'],
      adminOrigin: 'https://admin.internal',
      serviceIdentities: [],
    },
  };
}

function envelope(
  streamId: string,
  sequence: number,
  payload: ReportEvent,
  eventId = randomUUID(),
): EventEnvelope {
  return {
    eventId,
    streamId,
    sequence,
    occurredAt,
    schemaVersion: 1,
    actor: { id: 'integration-test', kind: 'system' },
    payload,
  };
}

function eventFixtures(): ReportEvent[] {
  const hierarchy = { rootId: 'mission-1', parentId: null, depth: 0, path: ['mission-1'] };
  const feedback = {
    id: 'feedback-1',
    sectionId: 'section-1',
    authorId: 'reviewer-1',
    body: 'Looks good',
    status: 'open' as const,
    createdAt: occurredAt,
  };
  const decision = {
    id: 'decision-1',
    sectionId: 'section-1',
    goalId: 'goal-1',
    selectedOptionIds: ['option-1'],
    status: 'accepted' as const,
    decidedAt: occurredAt,
  };

  return [
    {
      type: 'report.initialized',
      reportId: 'report-1',
      teamId: 'team-1',
      missionId: 'mission-1',
      title: 'Report',
    },
    {
      type: 'report.outline_captured',
      sections: [
        {
          id: 'section-1',
          goalId: 'goal-1',
          title: 'Summary',
          summary: 'Summary',
          order: 0,
          stepIds: [],
          adjustmentRequestIds: [],
          evidenceIds: [],
        },
      ],
    },
    {
      type: 'workspace.workflow_snapshot_captured',
      snapshot: {
        id: 'snapshot-1',
        capturedAt: occurredAt,
        missionId: 'mission-1',
        missionHierarchy: hierarchy,
        previousMissionIds: [],
        goals: [{ goalId: 'goal-1', order: 0, hierarchy }],
      },
    },
    { type: 'workspace.result_submitted' },
    {
      type: 'document.snapshot_captured',
      snapshot: {
        reportId: 'report-1',
        missionId: 'mission-1',
        documentId: 'document-1',
        documentTitle: 'Source',
        source: 'notion',
        capturedAt: occurredAt,
        blocks: [{ id: 'block-1', type: 'paragraph', text: 'Text' }],
        candidateAnchorIds: [],
      },
    },
    {
      type: 'review.session_opened',
      session: {
        id: 'session-1',
        status: 'open',
        openedAt: occurredAt,
        feedback: [],
        decisions: [],
      },
    },
    { type: 'review.feedback_recorded', sessionId: 'session-1', feedback },
    {
      type: 'review.feedback_resolved',
      sessionId: 'session-1',
      feedbackId: 'feedback-1',
      resolvedAt: occurredAt,
    },
    { type: 'review.decision_accepted', sessionId: 'session-1', decision },
    {
      type: 'evidence.attached',
      evidence: { id: 'evidence-1', kind: 'test_case', label: 'Integration test' },
    },
    {
      type: 'publication.prepared',
      publication: {
        id: 'publication-1',
        target: 'github',
        evidenceIds: ['evidence-1'],
        status: 'prepared',
        preparedAt: occurredAt,
      },
    },
    {
      type: 'publication.completed',
      publicationId: 'publication-1',
      completedAt: occurredAt,
      externalRef: 'https://example.test/report/1',
    },
  ];
}
