import type { Provider } from '@nestjs/common';
import { ReportingPrismaClientService } from './reporting-prisma-client.service.js';
import { reportingRuntimeOptionsProvider } from './reporting-runtime.config.js';

export const reportingRuntimeProviders = [
  reportingRuntimeOptionsProvider,
  ReportingPrismaClientService,
] satisfies readonly Provider[];
