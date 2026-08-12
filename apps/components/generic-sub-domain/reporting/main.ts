import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startReportingApplication } from './composition/runtime/start-reporting-application.js';

const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../../');

async function bootstrap() {
  // Hybrid app: HTTP + gRPC microservice を同時起動
  const app = await NestFactory.create(AppModule);
  const runtime = await startReportingApplication(app, {
    grpcProtoPath: join(
      COLLAB_ROOT,
      'apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report.proto',
    ),
  });

  console.log(`Report HTTP server listening on port ${runtime.http.port}`);
  console.log(`Report gRPC server listening on ${runtime.grpc.url}`);
}

bootstrap();
