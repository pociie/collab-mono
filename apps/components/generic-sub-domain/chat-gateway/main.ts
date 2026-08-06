import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { AppModule } from './app.module.js';
import { resolveChatGatewaySecurityOptions } from './composition/security/chat-gateway-security.options.js';
import { createExactCorsOrigin } from './adapters/security/exact-origin-policy.js';

async function bootstrap() {
  const security = resolveChatGatewaySecurityOptions();
  const app = await NestFactory.create(AppModule);
  app.useWebSocketAdapter(new IoAdapter(app));
  app.enableCors({
    credentials: true,
    origin: createExactCorsOrigin(security.trustedOrigins),
  });
  const port = Number(process.env['CHAT_PORT'] ?? 3001);
  await app.listen(port);
  console.log(`Chat WebSocket server listening on :${port}`);
}

bootstrap();
