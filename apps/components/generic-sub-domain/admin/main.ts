import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { resolveAdminSecurityRuntimeOptions } from './composition/runtime/admin-security-runtime.options.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const security = resolveAdminSecurityRuntimeOptions();
  app.enableCors({
    origin: [...security.trustedOrigins],
    credentials: true,
  });
  const port = Number(process.env['TEAM_PORT'] ?? 3003);
  await app.listen(port);
  console.log(`Team HTTP server listening on :${port}`);
}

bootstrap();
