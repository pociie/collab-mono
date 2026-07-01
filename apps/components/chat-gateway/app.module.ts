import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { chatCommandHandlers, chatEventHandlers } from './adapters/inbound/cqrs/index.js';
import { ChatGateway } from './adapters/inbound/websocket/chat.gateway.js';
import { CHAT_GATEWAY_PROVIDERS } from './composition/chat-gateway.providers.js';

@Module({
  imports: [CqrsModule],
  providers: [
    ChatGateway,
    ...CHAT_GATEWAY_PROVIDERS,
    ...chatCommandHandlers,
    ...chatEventHandlers,
  ],
})
export class AppModule {}
