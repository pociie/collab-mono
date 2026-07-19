import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });
  const port = Number(process.env['TEAM_PORT'] ?? 3003);
  await app.listen(port);
  console.log(`Team HTTP server listening on :${port}`);
}

bootstrap();
