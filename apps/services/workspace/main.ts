import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });
  const port = Number(process.env['WORKSPACE_PORT'] ?? 3002);
  await app.listen(port);
  console.log(`Workspace HTTP server listening on :${port}`);
}

bootstrap();
