import type { Provider } from '@nestjs/common';
import { ChatPromptClientPublisherService } from '../adapters/outbound/socket/chat-prompt-client-publisher.service.js';
import { ChatSocketEmitterService } from '../adapters/outbound/socket/chat-socket-emitter.service.js';
import {
  CHAT_CLIENT_REGISTRY,
} from '../application/ports/client/chat-client-registry.js';
import {
  CHAT_PROMPT_CLIENT_PUBLISHER,
} from '../application/ports/outbound/publisher/chat-prompt-client-publisher.js';

export const CHAT_CLIENT_PROJECTION_PROVIDERS: Provider[] = [
  {
    provide: CHAT_PROMPT_CLIENT_PUBLISHER,
    useClass: ChatPromptClientPublisherService,
  },
  {
    provide: ChatSocketEmitterService,
    useClass: ChatSocketEmitterService,
  },
  {
    provide: CHAT_CLIENT_REGISTRY,
    useExisting: ChatSocketEmitterService,
  },
];
