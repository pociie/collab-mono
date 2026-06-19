import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { ReportController } from './report.controller.js';
import { ReportHttpController } from './report-http.controller.js';
import { createInMemoryReportComposition } from '@collab/service-report/engine';

const composition = createInMemoryReportComposition();

@Module({
  controllers: [ReportController, ReportHttpController],
  providers: [
    { provide: 'REPORT_COMMANDS', useValue: composition.commands },
    { provide: 'REPORT_READER', useValue: composition.reader },
  ],
})
export class AppModule {}
