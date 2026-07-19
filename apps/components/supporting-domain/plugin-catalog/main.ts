import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../../');

async function bootstrap() {
  const url =
    process.env['PLUGIN_CATALOG_GRPC_URL'] ??
    process.env['PLUGIN_SETTINGS_GRPC_URL'] ??
    '0.0.0.0:5010';

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      url,
      package: 'collab.plugin_catalog.v1',
      protoPath: join(
        COLLAB_ROOT,
        'apps/components/generic-sub-domain/plugin-catalog/adapters/inbound/grpc/plugin-catalog.proto',
      ),
    },
  });

  await app.listen();
  console.log('Plugin catalog gRPC server listening on', url);
}

bootstrap();
