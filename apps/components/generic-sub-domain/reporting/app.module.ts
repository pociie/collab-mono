import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import {
  reportCommandHandlers,
  reportEventHandlers,
  reportQueryHandlers,
} from './cqrs/index.js';
import { reportProviders } from './providers/report.providers.js';
import { ReportController } from './report.controller.js';
import { ReportHttpController } from './report-http.controller.js';

@Module({
  imports: [CqrsModule],
  controllers: [ReportController, ReportHttpController],
  providers: [
    ...reportProviders,
    ...reportCommandHandlers,
    ...reportQueryHandlers,
    ...reportEventHandlers,
  ],
})
export class AppModule {}
