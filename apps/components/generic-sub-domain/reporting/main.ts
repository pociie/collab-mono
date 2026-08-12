import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPORTING_RUNTIME_OPTIONS } from './composition/runtime/reporting-runtime.config.js';
import type { ReportingRuntimeOptions } from './composition/runtime/reporting-runtime.options.js';

const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../../');

async function bootstrap() {
  // Hybrid app: HTTP + gRPC microservice を同時起動
  const app = await NestFactory.create(AppModule);
  const runtime = app.get<ReportingRuntimeOptions>(REPORTING_RUNTIME_OPTIONS);
  app.enableShutdownHooks();
  app.enableCors({
    credentials: true,
    origin(origin, callback) {
      callback(null, origin !== undefined && runtime.security.trustedOrigins.includes(origin));
    },
  });

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      url: runtime.grpc.url,
      package: 'collab.report.v1',
      protoPath: join(
        COLLAB_ROOT,
        'apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report.proto',
      ),
    },
  });

  await app.startAllMicroservices();
  await app.listen(runtime.http.port);

  console.log(`Report HTTP server listening on port ${runtime.http.port}`);
  console.log(`Report gRPC server listening on ${runtime.grpc.url}`);
}

bootstrap();
