import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { assertAuthSessionConfiguration } from './adapters/inbound/http/auth-session.js';

async function bootstrap() {
  assertAuthSessionConfiguration();
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });
  const port = Number(process.env['TEAM_PORT'] ?? 3003);
  await app.listen(port);
  console.log(`Team HTTP server listening on :${port}`);
}

bootstrap();
