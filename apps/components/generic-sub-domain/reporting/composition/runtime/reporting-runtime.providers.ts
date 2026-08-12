import type { Provider } from '@nestjs/common';
import {
  REPORT_RUNTIME_ACCEPTANCE,
  REPORT_RUNTIME_DEPENDENCY_READINESS,
} from '../../adapters/inbound/http/report-runtime-health.contract.js';
import { ReportingPrismaClientService } from './reporting-prisma-client.service.js';
import { ReportingReadinessStateService } from './reporting-readiness-state.service.js';
import { reportingRuntimeOptionsProvider } from './reporting-runtime.config.js';

export const reportingRuntimeProviders = [
  reportingRuntimeOptionsProvider,
  ReportingReadinessStateService,
  ReportingPrismaClientService,
  { provide: REPORT_RUNTIME_ACCEPTANCE, useExisting: ReportingReadinessStateService },
  { provide: REPORT_RUNTIME_DEPENDENCY_READINESS, useExisting: ReportingPrismaClientService },
] satisfies readonly Provider[];
