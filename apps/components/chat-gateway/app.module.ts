import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { chatCommandHandlers, chatEventHandlers } from './adapters/inbound/cqrs/index.js';
import { ChatGateway } from './adapters/inbound/websocket/chat.gateway.js';
import { CHAT_GATEWAY_PROVIDERS } from './composition/chat-gateway.providers.js';

@Controller()
class HealthController {
  @Get('health')
  health(): { ok: true; service: string } {
    return { ok: true, service: 'chat-gateway' };
  }
}

@Module({
  imports: [CqrsModule],
  controllers: [HealthController],
  providers: [
    ChatGateway,
    ...CHAT_GATEWAY_PROVIDERS,
    ...chatCommandHandlers,
    ...chatEventHandlers,
  ],
})
export class AppModule {}
