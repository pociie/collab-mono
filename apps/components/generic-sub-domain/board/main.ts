import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { resolveBoardSecurityRuntimeOptions } from './composition/security/board-security.options.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const security = resolveBoardSecurityRuntimeOptions();
  app.enableCors({ origin: [...security.trustedOrigins], credentials: true });
  const port = Number(process.env['WORKSPACE_PORT'] ?? 3002);
  await app.listen(port);
  console.log(`Workspace HTTP server listening on :${port}`);
}

bootstrap();
