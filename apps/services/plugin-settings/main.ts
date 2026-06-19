import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const COLLAB_ROOT = process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../');

async function bootstrap() {
  const url = process.env['PLUGIN_SETTINGS_GRPC_URL'] ?? '0.0.0.0:5010';

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      url,
      package: 'collab.plugin_settings.v1',
      protoPath: join(COLLAB_ROOT, 'services/plugin-settings/adapters/inbound/grpc/plugin-settings.proto'),
    },
  });

  await app.listen();
  console.log('Plugin-settings gRPC server listening on', url);
}

bootstrap();
