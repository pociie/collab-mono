import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const COLLAB_ROOT = process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../');

async function bootstrap() {
  const url = process.env['PROVENANCE_GRPC_URL'] ?? process.env['TRACKER_GRPC_URL'] ?? '0.0.0.0:5002';
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.GRPC,
    options: {
      url,
      package: 'collab.provenance.v1',
      protoPath: join(COLLAB_ROOT, 'generic-sub-domain/provenance/adapters/inbound/grpc/provenance.proto'),
    },
  });
  await app.listen();
  console.log('Provenance gRPC server listening on', url);
}

bootstrap();
