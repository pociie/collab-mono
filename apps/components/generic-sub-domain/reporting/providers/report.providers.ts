import type {
  DeployMissionReport,
  ReportCommandPort,
  ReportReaderPort,
  ReportSessionAuthorityReader,
} from '../index.js';
import type { ReportComposition } from '../engine.js';
import { createInMemoryReportComposition, createReportComposition } from '../engine.js';
import { createPostgresqlReportEventJournal } from '../adapters/outbound/postgresql/postgresql-report-event-journal.js';
import { createUuidEventIdGenerator } from '../adapters/outbound/postgresql/uuid-event-id-generator.js';
import { AdminSessionAuthorityReader } from '../adapters/outbound/http/admin-session-authority.reader.js';
import type { ReportingSecurityOptions } from '../composition/security/reporting-security.options.js';
import {
  REPORT_COMMANDS,
  REPORT_COMPOSITION,
  REPORT_DEPLOY_MISSION,
  REPORT_GRPC_AUTHORITY,
  REPORT_READER,
  REPORT_SECURITY_OPTIONS,
  REPORT_SESSIONS,
} from './report.tokens.js';
import { ReportGrpcAuthorityResolver } from '../adapters/inbound/grpc/security/report-grpc-authority.js';
import { ReportingPrismaClientService } from '../composition/runtime/reporting-prisma-client.service.js';
import { REPORTING_RUNTIME_OPTIONS } from '../composition/runtime/reporting-runtime.config.js';
import type { ReportingRuntimeOptions } from '../composition/runtime/reporting-runtime.options.js';

export const reportProviders = [
  {
    provide: REPORT_SECURITY_OPTIONS,
    useFactory: (runtime: ReportingRuntimeOptions): ReportingSecurityOptions => runtime.security,
    inject: [REPORTING_RUNTIME_OPTIONS],
  },
  {
    provide: REPORT_SESSIONS,
    useFactory: (options: ReportingSecurityOptions): ReportSessionAuthorityReader =>
      new AdminSessionAuthorityReader({ adminOrigin: options.adminOrigin }),
    inject: [REPORT_SECURITY_OPTIONS],
  },
  {
    provide: REPORT_GRPC_AUTHORITY,
    useFactory: (
      sessions: ReportSessionAuthorityReader,
      options: ReportingSecurityOptions,
    ): ReportGrpcAuthorityResolver =>
      new ReportGrpcAuthorityResolver(sessions, options.serviceIdentities),
    inject: [REPORT_SESSIONS, REPORT_SECURITY_OPTIONS],
  },
  {
    provide: REPORT_COMPOSITION,
    useFactory: (
      runtime: ReportingRuntimeOptions,
      database: ReportingPrismaClientService,
    ): ReportComposition =>
      runtime.persistence.driver === 'memory'
        ? createInMemoryReportComposition()
        : createReportComposition({
            journal: createPostgresqlReportEventJournal(database.client()),
            ids: createUuidEventIdGenerator(),
          }),
    inject: [REPORTING_RUNTIME_OPTIONS, ReportingPrismaClientService],
  },
  {
    provide: REPORT_COMMANDS,
    useFactory: (composition: ReportComposition): ReportCommandPort => composition.commands,
    inject: [REPORT_COMPOSITION],
  },
  {
    provide: REPORT_READER,
    useFactory: (composition: ReportComposition): ReportReaderPort => composition.reader,
    inject: [REPORT_COMPOSITION],
  },
  {
    provide: REPORT_DEPLOY_MISSION,
    useFactory: (composition: ReportComposition): DeployMissionReport => composition.deployMission,
    inject: [REPORT_COMPOSITION],
  },
];
