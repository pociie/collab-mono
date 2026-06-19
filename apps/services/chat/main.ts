import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });
  const port = Number(process.env['CHAT_PORT'] ?? 3001);
  await app.listen(port);
  console.log(`Chat WebSocket server listening on :${port}`);
}

bootstrap();
