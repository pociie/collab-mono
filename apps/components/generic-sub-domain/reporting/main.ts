import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveReportingSecurityOptions } from './composition/security/reporting-security.options.js';

const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../../');

async function bootstrap() {
  const security = resolveReportingSecurityOptions();
  const grpcUrl = process.env['REPORT_GRPC_URL'] ?? '0.0.0.0:5001';
  const httpPort = Number(process.env['REPORT_HTTP_PORT'] ?? 3004);

  // Hybrid app: HTTP + gRPC microservice を同時起動
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    credentials: true,
    origin(origin, callback) {
      callback(null, origin !== undefined && security.trustedOrigins.includes(origin));
    },
  });

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      url: grpcUrl,
      package: 'collab.report.v1',
      protoPath: join(
        COLLAB_ROOT,
        'apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report.proto',
      ),
    },
  });

  await app.startAllMicroservices();
  await app.listen(httpPort);

  console.log(`Report HTTP server listening on port ${httpPort}`);
  console.log(`Report gRPC server listening on ${grpcUrl}`);
}

bootstrap();
