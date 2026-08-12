import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { reportCommandHandlers, reportEventHandlers, reportQueryHandlers } from './cqrs/index.js';
import { reportProviders } from './providers/report.providers.js';
import { ReportController } from './report.controller.js';
import { ReportHttpController } from './report-http.controller.js';
import { ReportSafeHttpExceptionFilter } from './adapters/inbound/http/report-http-security.js';
import { createReportingRuntimeConfigModule } from './composition/runtime/reporting-runtime.config.js';
import { reportingRuntimeProviders } from './composition/runtime/reporting-runtime.providers.js';

@Module({
  imports: [createReportingRuntimeConfigModule(), CqrsModule],
  controllers: [ReportController, ReportHttpController],
  providers: [
    { provide: APP_FILTER, useClass: ReportSafeHttpExceptionFilter },
    ...reportingRuntimeProviders,
    ...reportProviders,
    ...reportCommandHandlers,
    ...reportQueryHandlers,
    ...reportEventHandlers,
  ],
})
export class AppModule {}
